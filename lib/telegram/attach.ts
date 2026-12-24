/**
 * Attaches a Telegram chat to a partner, used by both ways a channel gets connected:
 *   - the bot's webhook (`channel_added`), and
 *   - the site checking Telegram itself (lib/telegram/direct.ts), when the bot sends nothing.
 * A sub-admin (or the admin) connects their own channels with attachTeamChannel().
 * Rules: one owner and one bot per channel, a connected channel can't be claimed by anyone else; channels only; the landing-page ("primary") channel must be the one the landing page links to.
 */
import type { Types } from "mongoose";
import { ConnectToken, type ConnectKind } from "@/lib/models/ConnectToken";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { AdminUser } from "@/lib/models/AdminUser";
import { descendantsOf, loadTeam } from "@/lib/admin-scope";
import { TelegramGroup, type ITelegramGroup, type TelegramChatType } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";

export interface ChatInfo {
  chatId: string;
  chatType: TelegramChatType;
  title: string;
  username: string | null;
  addedBy?: string;
  addedByName?: string;
  via?: "bot" | "site";
  /** The person connecting was seen to be an admin of the channel. The bot's webhook always proves it. */
  verified?: boolean;
}

export interface AttachPartner {
  _id: Types.ObjectId;
  name: string;
  telegramLink: string;
  telegramUserId?: string;
}

export interface AttachSession {
  _id: Types.ObjectId;
  kind?: ConnectKind;
}

export type AttachResult =
  | { ok: true; groupId: string; isPrimary: boolean; message: string }
  | { ok: false; error: string; message: string; expectedUsername?: string };

export const TAKEN = "This channel is already connected to another account. Its owner has to disconnect it first.";
export const OTHER_BOT = "This channel is already connected through another bot. Disconnect it first, then connect it again.";

type Known = Pick<ITelegramGroup, "_id" | "chatId" | "active" | "partnerId" | "ownerAdminId" | "teamOwned" | "platformBot" | "managedBotId">;
export const isTeamChannel = (g: Pick<ITelegramGroup, "teamOwned" | "platformBot">): boolean => g.teamOwned === true || g.platformBot === false;
/** Who a channel belongs to: "p:<partner>" or "a:<sub-admin>" / "a:" (the admin). */
const ownerOf = (g: Pick<ITelegramGroup, "partnerId" | "ownerAdminId">): string => (g.partnerId ? `p:${String(g.partnerId)}` : `a:${String(g.ownerAdminId ?? "")}`);

/** The stored channel, found by its id or (saved by the site before the id was known) its @username. */
async function knownChannel(chat: ChatInfo): Promise<Known | null> {
  const g = await TelegramGroup.findOne({ chatId: chat.chatId }).lean();
  if (g || !chat.username || !/^-?\d+$/.test(chat.chatId)) return g as Known | null;
  const byName = await TelegramGroup.findOneAndUpdate({ chatId: `@${chat.username}` }, { $set: { chatId: chat.chatId } }, { returnDocument: "after" }).lean();
  return byName as Known | null;
}

/**
 * Writes the channel for its owner. Two people connecting the same channel at once can't both win: the unique
 * chatId decides. A channel given up by someone else starts as a new record, so the old owner's numbers and
 * history stay with the old owner. Returns null when the channel is taken.
 */
export async function claimChannel(chat: ChatInfo, owner: { partnerId: Types.ObjectId | null; ownerAdminId: Types.ObjectId | null }, set: Partial<ITelegramGroup>): Promise<ITelegramGroup | null> {
  const old = await TelegramGroup.findOne({ chatId: chat.chatId }).lean();
  if (old && !old.active && ownerOf(old) !== ownerOf(owner)) {
    await TelegramGroup.updateOne({ _id: old._id, active: false }, { $set: { chatId: `${old.chatId}#${String(old._id)}${Date.now()}`, isPrimary: false } });
    await Delivery.updateMany({ groupId: old._id, status: { $in: ["generating", "pending_approval"] } }, { $set: { status: "failed", failedStage: "send", error: "group_reassigned" } });
  }
  const now = new Date();
  const mine = owner.partnerId ? { partnerId: owner.partnerId } : { partnerId: null, ownerAdminId: owner.ownerAdminId };
  try {
    return (await TelegramGroup.findOneAndUpdate(
      { chatId: chat.chatId, ...mine },
      {
        $set: {
          ...owner, title: chat.title, chatType: chat.chatType, username: chat.username, active: true, connectedVia: chat.via ?? "bot", disconnectedAt: null, disconnectReason: null,
          ...(chat.addedBy ? { connectedByTelegramUserId: chat.addedBy } : {}),
          ...(chat.addedByName ? { connectedByTelegramUsername: chat.addedByName } : {}),
          // Already connected: join counting just goes on.
          ...(old?.active ? {} : { connectedAt: now, joinsTrackedSince: now }),
          ...set,
        },
      },
      { upsert: true, returnDocument: "after" }
    ).lean()) as ITelegramGroup | null;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return null;
    throw e;
  }
}

/** The partner a sub-admin's channel was assigned to, when that sub-admin connects it again and the partner is still theirs. */
export async function assignedPartner(known: Known | null, owner: Types.ObjectId | null): Promise<Types.ObjectId | null> {
  if (!known?.partnerId || known.active || !isTeamChannel(known) || String(known.ownerAdminId ?? "") !== String(owner ?? "")) return null;
  const p = await Partner.findById(known.partnerId).select("createdByAdminId").lean();
  if (!p) return null;
  return !owner || (!!p.createdByAdminId && descendantsOf(String(owner), await loadTeam()).has(String(p.createdByAdminId))) ? p._id : null;
}

/** Closes the session for this channel. False when it was already used for a different one. */
async function closeSession(session: AttachSession, chatId: string): Promise<boolean> {
  const won = await ConnectToken.findOneAndUpdate({ _id: session._id, usedAt: null }, { $set: { usedAt: new Date(), usedForChatId: chatId, error: null, errorMessage: null } }).lean();
  return !!won || !!(await ConnectToken.exists({ _id: session._id, usedForChatId: chatId }));
}
const SESSION_USED = "This connect request was already used. Press Connect again.";

/** Connects a channel for a sub-admin (ownerAdminId) or the admin (null) through the company bot. */
export async function attachTeamChannel(session: AttachSession & { ownerAdminId?: Types.ObjectId | null }, chat: ChatInfo): Promise<AttachResult> {
  const refuse = async (error: string, message: string): Promise<AttachResult> => {
    await recordRefusal(session, error, message);
    return { ok: false, error, message };
  };
  const owner = session.ownerAdminId ?? null;
  if (chat.chatType !== "channel") return refuse("not_a_channel", "That is a group. Please add the bot to a channel.");
  const account = owner ? await AdminUser.findOne({ _id: owner, role: "subadmin" }).select("name email isActive").lean() : null;
  if (owner && (!account || account.isActive === false)) return refuse("no_account", "This account is no longer active.");
  const done = async (id: unknown, message: string): Promise<AttachResult> => {
    if (!(await closeSession(session, chat.chatId))) return { ok: false, error: "session_used", message: SESSION_USED };
    await ConnectToken.updateOne({ _id: session._id }, { $set: { groupId: id } });
    return { ok: true, groupId: String(id), isPrimary: false, message };
  };

  const known = await knownChannel(chat);
  if (known?.active) {
    if (known.platformBot === false) return refuse("other_bot", OTHER_BOT);
    const holder = known.partnerId ? (await Partner.findById(known.partnerId).select("createdByAdminId").lean())?.createdByAdminId : known.ownerAdminId;
    const below = !owner || (!!holder && descendantsOf(String(owner), await loadTeam()).has(String(holder)));
    return below ? done(known._id, `${chat.title} was already connected.`) : refuse("taken", TAKEN);
  }
  const g = await claimChannel(chat, { partnerId: await assignedPartner(known, owner), ownerAdminId: owner }, { teamOwned: true, platformBot: true, managedBotId: null, isPrimary: false, linkMatched: null });
  if (!g) return refuse("taken", TAKEN);
  return done(g._id, `${chat.title} is connected to ${account ? account.name || account.email : "the admin"}.`);
}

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

  const known = await knownChannel(chat);
  const owned = known && ownerOf(known) === ownerOf({ partnerId: partner._id });
  if (known?.active && known.platformBot === false) return refuse("other_bot", OTHER_BOT);
  // A channel of a deleted partner is free again.
  if (known?.active && !owned && !(known.partnerId && !(await Partner.exists({ _id: known.partnerId })))) return refuse("taken", TAKEN);
  if (!owned && chat.via === "site" && !chat.verified) {
    return refuse("not_verified", "Press Connect again and tap Start in the bot, so we can check that you are an admin of the channel.");
  }

  const expected = channelUsername(partner.telegramLink);
  const hasPrimary = await TelegramGroup.exists({ partnerId: partner._id, active: true, isPrimary: true, chatId: { $ne: chat.chatId } });
  let kind: "primary" | "extra" = session?.kind === "extra" ? "extra" : "primary";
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

  if (session && !(await closeSession(session, chat.chatId))) return { ok: false, error: "session_used", message: SESSION_USED };

  const isPrimary = kind === "primary";
  // Still "active" but its partner is gone: release it first.
  if (known?.active && !owned) await TelegramGroup.updateOne({ _id: known._id }, { $set: { active: false, disconnectedAt: new Date(), disconnectReason: "partner_deleted" } });
  const keepTeam = owned && known.teamOwned ? { ownerAdminId: known.ownerAdminId ?? null } : { ownerAdminId: null };
  const group = await claimChannel(chat, { partnerId: partner._id, ...keepTeam }, { isPrimary, linkMatched: isPrimary ? linkMatched : null, platformBot: true, managedBotId: null });
  if (!group) return refuse("taken", TAKEN);

  if (session) await ConnectToken.updateOne({ _id: session._id }, { $set: { groupId: group._id } });
  if (isPrimary) {
    await TelegramGroup.updateMany({ partnerId: partner._id, _id: { $ne: group._id }, isPrimary: true }, { $set: { isPrimary: false } });
  }
  if (chat.addedBy && (isPrimary || !partner.telegramUserId)) {
    await Partner.updateOne({ _id: partner._id }, { $set: { telegramUserId: chat.addedBy, ...(chat.addedByName ? { telegramUsername: chat.addedByName } : {}) } });
  }
  return {
    ok: true,
    groupId: String(group._id),
    isPrimary,
    message: `Connected to ${partner.name}'s partner account${isPrimary ? " as the landing-page channel" : ""}.`,
  };
}
