/**
 * The site checks Telegram itself for the bot in the partner's landing-page channel, so connecting
 * works even when the bot sends no webhook (Telegram gives bots no "/start" in channels).
 *
 * getChat(@channel) + getChatMember(bot) → numeric chat id, type, admin rights (bot/service.ts inspectChat).
 * Only public channels (t.me/<username>) can be checked; private invite-link channels need the webhook.
 */
import { dbConnect } from "@/lib/db";
import { BotError, botConfigured, botUsername, inspectChat, isChatAdmin } from "@/bot";
import { ConnectToken, type IConnectToken } from "@/lib/models/ConnectToken";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";
import { attachChannel, attachTeamChannel, recordRefusal, type AttachResult } from "@/lib/telegram/attach";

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
  const bot = `@${(() => { try { return botUsername(); } catch { return "our bot"; } })()}`;
  const alreadyMine = await TelegramGroup.findOne({ partnerId: partner._id, active: true, username }).select("_id isPrimary").lean();

  try {
    if (botConfigured()) {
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
      const before = await TelegramGroup.exists({ partnerId: partner._id, chatId: { $in: [info.chatId, `@${username}`] } });
      if (!s.telegramUserId && !before) return note("not_started", `Open ${bot} from the Connect button and tap Start, so we can check that you are an admin of @${username}.`);
      if (s.telegramUserId && !(await isChatAdmin(info.chatId, s.telegramUserId))) {
        await recordRefusal(session, "not_owner", `Your Telegram account is not an admin of @${username}. Use the account that manages the channel.`);
        return { ok: false, error: "waiting", message: "" };
      }
      return attachChannel(partner, session, {
        chatId: info.chatId,
        chatType: info.type === "private" ? "group" : info.type,
        title: info.title,
        username: info.username ?? username,
        via: "site",
        verified: !!s.telegramUserId,
      });
    }

    console.warn("[telegram] BOT_TOKEN is not set: cannot check channels");
    return note("site_not_configured", "We can't confirm the connection automatically yet (the bot is not configured). Please contact the admin; your channel setup is fine.");
  } catch (e) {
    // Not found / not a member yet are the normal "still waiting" answers.
    if (e instanceof BotError && (e.status === 400 || e.status === 403 || e.status === 404)) return { ok: false, error: "waiting", message: "" };
    console.error("[telegram] channel check failed:", e instanceof Error ? e.message : e);
    return note("check_failed", "Couldn't reach Telegram to check. Retrying…");
  }
}

/**
 * Cron: channels connected by the site's own check are unknown to the bot, so it sends no
 * "removed" webhook for them. Re-check that the bot can still post; mark them disconnected otherwise.
 */
export async function verifySiteChannels(max = 30): Promise<number> {
  if (!botConfigured()) return 0;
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

/** A sub-admin added the bot before pressing Connect, or the webhook was missed: checks one public channel by name. */
export async function checkTeamChannel(session: IConnectToken, usernameIn: string): Promise<AttachResult> {
  const no = (message: string): AttachResult => ({ ok: false, error: "waiting", message });
  const username = channelUsername(usernameIn.trim().startsWith("@") || usernameIn.includes("/") ? usernameIn : `@${usernameIn.trim()}`);
  if (!username) return no("Enter the channel's public @username.");
  if (!session.telegramUserId) return no("Open the bot and tap Start first, so we know which Telegram account is yours.");
  try {
    const info = await inspectChat(`@${username}`);
    if (!info) return no(`Telegram can't find @${username}.`);
    if (!info.canPost) return no(`The bot is not an admin with "Post messages" in @${username} yet.`);
    if (!(await isChatAdmin(info.chatId, session.telegramUserId))) return no(`Your Telegram account is not an admin of @${username}.`);
    return attachTeamChannel(session, { chatId: info.chatId, chatType: info.type === "private" ? "group" : info.type, title: info.title, username: info.username ?? username, addedBy: session.telegramUserId, via: "site", verified: true });
  } catch {
    return no("Telegram can't be reached right now. Please try again.");
  }
}
