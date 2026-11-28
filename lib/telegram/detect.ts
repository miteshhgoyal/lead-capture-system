/**
 * The site checks Telegram itself for the bot in the partner's landing-page channel, so connecting
 * works even when the bot service sends no webhook (Telegram gives bots no "/start" in channels).
 *
 * With TELEGRAM_BOT_TOKEN: getChat(@channel) + getChatMember(bot) → numeric chat id, type, admin rights.
 * Without it: falls back to the bot service's GET /groups/@channel (if it accepts usernames).
 * Only public channels (t.me/<username>) can be checked; private invite-link channels need the webhook.
 */
import { dbConnect } from "@/lib/db";
import { BotError, groupInfo } from "@/lib/bot";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";
import { attachChannel, recordRefusal, type AttachResult } from "@/lib/telegram/attach";
import { directConfigured, inspectChat } from "@/lib/telegram/direct";

const MIN_INTERVAL_MS = 3000;

export type DetectOutcome = AttachResult | { ok: false; error: "waiting" | "not_checkable" | "check_failed"; message: string };

export async function detectSession(sessionId: string): Promise<DetectOutcome> {
  await dbConnect();
  const now = new Date();
  // Claim a check slot (throttle + only one check at a time per session).
  const s = await ConnectToken.findOneAndUpdate(
    {
      _id: sessionId,
      usedAt: null,
      expiresAt: { $gt: now },
      $or: [{ lastCheckAt: null }, { lastCheckAt: { $lt: new Date(now.getTime() - MIN_INTERVAL_MS) } }],
    },
    { $set: { lastCheckAt: now } },
    { returnDocument: "after" }
  ).lean();
  if (!s) return { ok: false, error: "waiting", message: "" };

  const partner = await Partner.findById(s.partnerId).select("name isActive telegramLink telegramUserId").lean();
  if (!partner?.isActive) return { ok: false, error: "not_checkable", message: "" };

  // The landing-page channel is the one we can look up by name. ("Add another channel" relies on the webhook.)
  const username = channelUsername(partner.telegramLink);
  if (!username || (s.kind ?? "primary") !== "primary") return { ok: false, error: "not_checkable", message: "" };

  const session = { _id: s._id, kind: s.kind };
  const note = async (code: string, message: string): Promise<DetectOutcome> => {
    await ConnectToken.updateOne({ _id: s._id, usedAt: null }, { $set: { checkCode: code, checkMessage: message } });
    return { ok: false, error: "waiting", message };
  };
  const bot = `@${(process.env.BOT_USERNAME ?? "").trim().replace(/^@/, "") || "our bot"}`;
  const alreadyMine = await TelegramGroup.findOne({ partnerId: partner._id, active: true, username }).select("_id isPrimary").lean();

  try {
    if (directConfigured()) {
      const info = await inspectChat(`@${username}`);
      if (!info) return note("channel_not_found", `Telegram can't find @${username}. Make sure the channel is public and its link is t.me/${username}.`);
      if (info.botStatus === "left" || info.botStatus === "kicked") return note("bot_not_in_channel", `${bot} is not in @${username} yet. Add it as an admin there.`);
      if (info.botStatus === "member") {
        await recordRefusal(session, "not_admin", "The bot is in the channel but not an admin. Make it an admin with \"Post messages\" on.");
        return { ok: false, error: "waiting", message: "" };
      }
      if (!info.canPost) {
        await recordRefusal(session, "cannot_post", "The bot is an admin but \"Post messages\" is off. Turn it on in the channel's admin settings.");
        return { ok: false, error: "waiting", message: "" };
      }
      if (alreadyMine?.isPrimary) {
        await ConnectToken.updateOne({ _id: s._id, usedAt: null }, { $set: { usedAt: now, groupId: alreadyMine._id } });
        return { ok: true, groupId: String(alreadyMine._id), isPrimary: true, message: "Already connected." };
      }
      return attachChannel(partner, session, {
        chatId: info.chatId,
        chatType: info.type === "private" ? "group" : info.type,
        title: info.title,
        username: info.username ?? username,
        via: "site",
      });
    }

    // No token on the site: ask the bot service (works if its /groups/{chat_id} accepts "@username").
    let g: Awaited<ReturnType<typeof groupInfo>>;
    try {
      g = await groupInfo(`@${username}`);
    } catch (e) {
      console.warn(`[telegram] TELEGRAM_BOT_TOKEN is not set and the bot service could not look up @${username}:`, e instanceof BotError ? e.code : e);
      return note(
        "site_not_configured",
        "We can't confirm the connection automatically yet (the site's Telegram token is missing). Please contact the admin; your channel setup is fine."
      );
    }
    if (!g.can_post) {
      if (/admin/i.test(g.status ?? "")) {
        await recordRefusal(session, "cannot_post", "The bot is an admin but \"Post messages\" is off. Turn it on in the channel's admin settings.");
      }
      return { ok: false, error: "waiting", message: "" };
    }
    return attachChannel(partner, session, { chatId: `@${username}`, chatType: "channel", title: g.title ?? username, username, via: "site" });
  } catch (e) {
    // Not found / not a member yet are the normal "still waiting" answers.
    if (e instanceof BotError && (e.status === 400 || e.status === 403 || e.status === 404)) return { ok: false, error: "waiting", message: "" };
    console.error("[telegram] channel check failed:", e instanceof Error ? e.message : e);
    return note("check_failed", "Couldn't reach Telegram to check. Retrying…");
  }
}

/**
 * Cron: channels connected by the site's own check are unknown to the bot service, so it sends no
 * "removed" webhook for them. Re-check that the bot can still post; mark them disconnected otherwise.
 */
export async function verifySiteChannels(max = 30): Promise<number> {
  if (!directConfigured()) return 0;
  await dbConnect();
  const list = await TelegramGroup.find({ active: true, connectedVia: "site" }).sort({ updatedAt: 1 }).limit(max).select("_id chatId").lean();
  let dropped = 0;
  for (const g of list) {
    try {
      const info = await inspectChat(g.chatId);
      if (!info || !info.canPost) {
        await TelegramGroup.updateOne(
          { _id: g._id, active: true },
          { $set: { active: false, disconnectedAt: new Date(), disconnectReason: info ? "bot_removed_or_blocked" : "removed_from_group" } }
        );
        dropped++;
      } else {
        // Touch the record (timestamps bump updatedAt) so the next run checks other channels first.
        await TelegramGroup.updateOne({ _id: g._id }, { $set: { title: info.title || g.chatId } });
      }
    } catch {
      /* Telegram unreachable: try next run */
    }
  }
  return dropped;
}

/** Cron: checks every open landing-page session (partner may have closed the page after adding the bot). */
export async function detectOpenSessions(max = 20): Promise<number> {
  await dbConnect();
  const open = await ConnectToken.find({ usedAt: null, expiresAt: { $gt: new Date() }, kind: "primary" }).sort({ createdAt: -1 }).limit(max).select("_id").lean();
  let connected = 0;
  for (const s of open) {
    const r = await detectSession(String(s._id));
    if (r.ok) connected++;
  }
  return connected;
}
