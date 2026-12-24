/**
 * Attaches a Telegram chat to a partner, used by both ways a channel gets connected:
 *   - the bot's webhook (`channel_added`), and
 *   - the site checking Telegram itself (lib/telegram/direct.ts), when the bot sends nothing.
 * Rules: channels only; the landing-page ("primary") channel must be the one the landing page links to.
 */
import type { Types } from "mongoose";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup, type TelegramChatType } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";

export interface ChatInfo {
  chatId: string;
  chatType: TelegramChatType;
  title: string;
  username: string | null;
  addedBy?: string;
  addedByName?: string;
  via?: "bot" | "site";
}

export interface AttachPartner {
  _id: Types.ObjectId;
  name: string;
  telegramLink: string;
  telegramUserId?: string;
}

export interface AttachSession {
  _id: Types.ObjectId;
  kind?: "primary" | "extra";
}

export type AttachResult =
  | { ok: true; groupId: string; isPrimary: boolean; message: string }
  | { ok: false; error: string; message: string; expectedUsername?: string };

/** Saves a refusal on the open session so the partner's page can show why nothing connected. */
export async function recordRefusal(session: AttachSession | null, error: string, message: string): Promise<void> {
  if (session) await ConnectToken.updateOne({ _id: session._id, usedAt: null }, { $set: { error, errorMessage: message, errorAt: new Date() } });
}

export async function attachChannel(partner: AttachPartner, session: AttachSession | null, chat: ChatInfo): Promise<AttachResult> {
  const refuse = async (error: string, message: string, extra: { expectedUsername?: string } = {}): Promise<AttachResult> => {
    await recordRefusal(session, error, message);
    return { ok: false, error, message, ...extra };
  };

  if (chat.chatType !== "channel") return refuse("not_a_channel", "That is a group. Please add the bot to your Telegram channel instead.");

  const expected = channelUsername(partner.telegramLink);
  const hasPrimary = await TelegramGroup.exists({ partnerId: partner._id, active: true, isPrimary: true, chatId: { $ne: chat.chatId } });
  let kind: "primary" | "extra" = session ? (session.kind ?? "primary") : "primary";
  // Adding the landing-page channel through "Add another channel" still makes it the landing-page channel.
  if (expected && chat.username === expected) kind = "primary";
  if (kind === "extra" && !hasPrimary && !expected) kind = "primary";

  let linkMatched: boolean | null = null;
  if (kind === "primary" && expected) {
    linkMatched = chat.username === expected;
    if (!linkMatched) {
      return refuse(
        "wrong_channel",
        `${chat.username ? `@${chat.username}` : "That channel"} is not the channel on your landing page. Add the bot to @${expected} first, or use "Add another channel".`,
        { expectedUsername: expected }
      );
    }
  }

  const now = new Date();
  if (session) {
    const won = await ConnectToken.findOneAndUpdate(
      { _id: session._id, usedAt: null },
      { $set: { usedAt: now, usedForChatId: chat.chatId, error: null, errorMessage: null } },
      { returnDocument: "after" }
    ).lean();
    if (!won) {
      const again = await ConnectToken.findOne({ _id: session._id, usedForChatId: chat.chatId }).lean();
      if (!again) return { ok: false, error: "session_used", message: "This connect request was already used. Press Connect again." };
    }
  }

  const isPrimary = kind === "primary";
  // A channel first saved by @username (site check without a bot token) gets its numeric id once known.
  if (chat.username && /^-?\d+$/.test(chat.chatId)) {
    const byName = await TelegramGroup.findOne({ chatId: `@${chat.username}` }).select("_id").lean();
    if (byName && !(await TelegramGroup.exists({ chatId: chat.chatId }))) {
      await TelegramGroup.updateOne({ _id: byName._id }, { $set: { chatId: chat.chatId } });
    }
  }
  const previous = await TelegramGroup.findOne({ chatId: chat.chatId }).select("_id partnerId").lean();
  const group = await TelegramGroup.findOneAndUpdate(
    { chatId: chat.chatId },
    {
      $set: {
        title: chat.title,
        chatType: chat.chatType,
        username: chat.username,
        isPrimary,
        linkMatched: isPrimary ? linkMatched : null,
        partnerId: partner._id,
        platformBot: true,
        active: true,
        connectedVia: chat.via ?? "bot",
        ...(chat.addedBy ? { connectedByTelegramUserId: chat.addedBy } : {}),
        ...(chat.addedByName ? { connectedByTelegramUsername: chat.addedByName } : {}),
        connectedAt: now,
        disconnectedAt: null,
        disconnectReason: null,
        joinsTrackedSince: now,
      },
    },
    { upsert: true, returnDocument: "after" }
  ).lean();
  if (!group) return { ok: false, error: "save_failed", message: "Could not save the channel. Please try again." };

  if (session) await ConnectToken.updateOne({ _id: session._id }, { $set: { groupId: group._id } });
  if (isPrimary) {
    await TelegramGroup.updateMany({ partnerId: partner._id, _id: { $ne: group._id }, isPrimary: true }, { $set: { isPrimary: false } });
  }
  if (chat.addedBy && (isPrimary || !partner.telegramUserId)) {
    await Partner.updateOne({ _id: partner._id }, { $set: { telegramUserId: chat.addedBy, ...(chat.addedByName ? { telegramUsername: chat.addedByName } : {}) } });
  }
  if (previous && String(previous.partnerId) !== String(partner._id)) {
    await Delivery.updateMany(
      { groupId: group._id, partnerId: previous.partnerId, status: { $in: ["generating", "pending_approval"] } },
      { $set: { status: "failed", failedStage: "send", error: "group_reassigned" } }
    );
  }
  return {
    ok: true,
    groupId: String(group._id),
    isPrimary,
    message: `Connected to ${partner.name}'s partner account${isPrimary ? " as the landing-page channel" : ""}.`,
  };
}
