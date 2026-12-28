/**
 * Bridge between the bot and the CRM. CRM-linked chats are the CRM's own TelegramGroup records, so the bot
 * keeps no second list: "is this chat linked?" is TelegramGroup { chatId, active: true }.
 *
 * connect()  the bot was added to a channel, or a group admin sent /start TOKEN → match it to a partner
 * removed()  the bot was removed / blocked → the partner sees it disconnected, sends stop
 * migrated() a group became a supergroup → the record follows the new chat id
 * updated()  title / @username changed
 * Tests swap the implementation with setCrm().
 */
import { randomBytes } from "node:crypto";
import type { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { ChannelReservation } from "@/lib/models/ChannelReservation";
import { ConnectLink } from "@/lib/models/ConnectLink";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup, type TelegramChatType } from "@/lib/models/TelegramGroup";
import { AdminUser } from "@/lib/models/AdminUser";
import { attachChannel, attachTeamChannel, OTHER_BOT } from "@/lib/telegram/attach";
import { recordUpdate } from "@/lib/telegram/events";
import type { TgUpdate } from "./telegram";
import { channelUsername, normUsername } from "@/lib/telegram/links";

export interface ConnectInput {
  chatId: string;
  chatType: TelegramChatType;
  title: string;
  username?: string | null;
  addedBy?: number | null;
  addedByName?: string | null;
  /** one-time token from a t.me/BOT?startgroup=TOKEN link */
  token?: string | null;
}
/** `tell`: the person pressed Start in the bot before, so the result can be sent to them. */
export type ConnectResult = ({ ok: true; partnerName: string; message: string } | { ok: false; error: string; message: string }) & { tell?: boolean };

export interface Crm {
  isLinked(chatId: string): Promise<boolean>;
  connect(input: ConnectInput): Promise<ConnectResult>;
  /** "/start connect_TOKEN" in a private chat: ties a Connect request to this Telegram account. */
  bind?(token: string, user: { id: number }): Promise<{ ok: true; name: string; lasting?: boolean } | { ok: false }>;
  removed(chatId: string, reason: string): Promise<void>;
  migrated(oldId: string, newId: string): Promise<void>;
  updated(chatId: string, info: { title?: string; username?: string | null }): Promise<void>;
  /** Joins, leaves, posts, reaction counts and people starting / blocking the bot. Returns true when /start was stored. */
  record?(update: TgUpdate): Promise<boolean>;
}

type Session = { _id: Types.ObjectId; partnerId: Types.ObjectId; kind?: "primary" | "extra" };
type PartnerLite = { _id: Types.ObjectId; name: string; isActive: boolean; telegramLink: string; telegramUserId?: string };
const PARTNER_FIELDS = "name isActive telegramLink telegramUserId";

/**
 * Matches a chat to its owner, in this order:
 *   1. the one-time token (group links)
 *   2. the Telegram account that added the bot pressed Start with a Connect link before: that request
 *      (a partner's, or a sub-admin's own channel). Telegram tells us who added the bot, so this proves ownership.
 *   3. the Telegram user connected that partner's channel before
 *   4. the partner this channel was connected to before
 * A landing page that merely links to the channel proves nothing, so it is not enough.
 * attachChannel() / attachTeamChannel() then apply the rules (channels only, one owner, one bot).
 */
async function connect(input: ConnectInput): Promise<ConnectResult> {
  await dbConnect();
  const now = new Date();
  const username = normUsername(input.username);
  const addedBy = input.addedBy ? String(input.addedBy) : "";
  const token = input.token ?? "";
  // A channel we are making for someone signing up: the sign-up connects it, nothing to match here.
  if (await ChannelReservation.exists({ chatId: input.chatId, partnerId: null })) return { ok: false, error: "no_session", message: "This channel is connected when the sign-up finishes." };
  const chat = { chatId: input.chatId, chatType: input.chatType, title: input.title, username: username || null, addedBy: addedBy || undefined, addedByName: input.addedByName || undefined, via: "bot" as const, verified: true };

  if (!token && addedBy) {
    const s = await ConnectToken.findOne({ telegramUserId: addedBy, usedAt: null, expiresAt: { $gt: now } }).sort({ boundAt: -1 }).lean();
    if (s?.kind === "team") {
      const r = await attachTeamChannel(s, chat);
      return r.ok ? { ok: true, partnerName: "their own account", message: r.message, tell: true } : { ok: false, error: r.error, message: r.message, tell: true };
    }
    const p = s?.partnerId ? ((await Partner.findOne({ _id: s.partnerId, isActive: true }).select(PARTNER_FIELDS).lean()) as PartnerLite | null) : null;
    if (s && p) {
      const r = await attachChannel(p, s as Session, chat);
      return r.ok ? { ok: true, partnerName: p.name, message: r.message, tell: true } : { ok: false, error: r.error, message: r.message, tell: true };
    }
  }

  const existing = await TelegramGroup.findOne({ chatId: input.chatId, active: true }).select("partnerId platformBot").lean();
  if (existing && !token) {
    if (existing.platformBot === false) return { ok: false, error: "other_bot", message: OTHER_BOT };
    if (!existing.partnerId) return { ok: true, partnerName: "their own account", message: "Already connected." };
    const owner = await Partner.findById(existing.partnerId).select("name").lean();
    if (owner) return { ok: true, partnerName: owner.name, message: `Already connected to ${owner.name}.` };
  }

  let session: Session | null = null;
  let partner: PartnerLite | null = null;
  if (token) {
    const t = await ConnectToken.findOne({ token, usedAt: null, expiresAt: { $gt: now } }).lean();
    const p = t ? ((await Partner.findById(t.partnerId).select(PARTNER_FIELDS).lean()) as PartnerLite | null) : null;
    if (t && p?.isActive) {
      session = t as Session;
      partner = p;
    }
  }

  if (!partner) {
    const sessions = (await ConnectToken.find({ usedAt: null, expiresAt: { $gt: now } }).sort({ createdAt: -1 }).limit(500).lean()) as Session[];
    const partners = (await Partner.find({ _id: { $in: sessions.map((s) => s.partnerId) }, isActive: true }).select(PARTNER_FIELDS).lean()) as PartnerLite[];
    const byId = new Map(partners.map((p) => [String(p._id), p]));
    const open = sessions.filter((s) => byId.has(String(s.partnerId)));
    const of = (s: Session) => byId.get(String(s.partnerId))!;

    // Never guessed from "only one request is open": that could hand a channel to a stranger.
    const pick = addedBy ? open.find((s) => of(s).telegramUserId === addedBy) : undefined;
    if (pick) {
      session = pick;
      partner = of(pick);
    }
  }

  // The bot is back in a channel this partner had connected before.
  if (!partner) {
    const before = await TelegramGroup.findOne({ chatId: input.chatId, partnerId: { $ne: null }, active: false }).select("partnerId").lean();
    if (before) partner = (await Partner.findOne({ _id: before.partnerId, isActive: true }).select(PARTNER_FIELDS).lean()) as PartnerLite | null;
  }

  if (!partner) {
    // They started the bot from someone's lasting link: the channel is that owner's.
    const link = addedBy ? await ConnectLink.findOne({ users: addedBy }).sort({ updatedAt: -1 }).lean() : null;
    if (link) {
      const s = await ConnectToken.create({ token: randomBytes(16).toString("base64url"), kind: "team", ownerAdminId: link.ownerAdminId, telegramUserId: addedBy, expiresAt: new Date(now.getTime() + 60_000) });
      const r = await attachTeamChannel(s, chat);
      return r.ok ? { ok: true, partnerName: "their own account", message: r.message, tell: true } : { ok: false, error: r.error, message: r.message, tell: true };
    }
    return { ok: false, error: "no_session", message: "Press Connect in your dashboard first, tap Start in this chat, then add the bot again." };
  }
  const r = await attachChannel(partner, session, chat);
  return r.ok ? { ok: true, partnerName: partner.name, message: r.message } : { ok: false, error: r.error, message: r.message };
}

export const mongoCrm: Crm = {
  async isLinked(chatId) {
    await dbConnect();
    return !!(await TelegramGroup.exists({ chatId, active: true, platformBot: { $ne: false } }));
  },
  connect,
  async bind(token, user) {
    await dbConnect();
    const now = new Date();
    // The first account that opens the link keeps it.
    const s = await ConnectToken.findOneAndUpdate(
      { token, usedAt: null, expiresAt: { $gt: now }, telegramUserId: { $in: [null, String(user.id)] } },
      { $set: { telegramUserId: String(user.id), boundAt: now } },
      { returnDocument: "after" }
    ).lean();
    if (!s) {
      const link = await ConnectLink.findOneAndUpdate({ code: token }, { $addToSet: { users: String(user.id) } }, { returnDocument: "after" }).lean();
      if (!link) return { ok: false };
      // Their latest link wins.
      await ConnectLink.updateMany({ _id: { $ne: link._id } }, { $pull: { users: String(user.id) } });
      const owner = link.ownerAdminId ? await AdminUser.findById(link.ownerAdminId).select("name email").lean() : null;
      return { ok: true, lasting: true, name: link.ownerAdminId ? owner?.name || owner?.email || "our team" : "the admin" };
    }
    if (s.kind !== "team") return { ok: true, name: (await Partner.findById(s.partnerId).select("name").lean())?.name ?? "your" };
    const a = s.ownerAdminId ? await AdminUser.findById(s.ownerAdminId).select("name email").lean() : null;
    return { ok: true, name: a ? a.name || a.email : "the admin" };
  },
  record: (update) => recordUpdate("platform", null, update),
  async removed(chatId, reason) {
    await dbConnect();
    // Only the channel's own bot can disconnect it: a sub-admin's bot may be the connected one.
    await TelegramGroup.updateOne({ chatId, active: true, platformBot: { $ne: false } }, { $set: { active: false, disconnectedAt: new Date(), disconnectReason: reason, joinsTrackedSince: null } });
  },
  async migrated(oldId, newId) {
    if (!oldId || !newId || oldId === newId) return;
    await dbConnect();
    // Deliveries point at the group document, not the chat id, so they follow the migration.
    if (await TelegramGroup.exists({ chatId: newId })) console.warn("[bot] migrated: new chat id already stored, keeping both records");
    else await TelegramGroup.updateOne({ chatId: oldId }, { $set: { chatId: newId } });
  },
  async updated(chatId, info) {
    await dbConnect();
    const g = await TelegramGroup.findOne({ chatId }).select("partnerId isPrimary title username").lean();
    if (!g) return;
    const set: Record<string, unknown> = {};
    if (info.title && info.title !== g.title) set.title = info.title;
    if (info.username !== undefined) {
      const u = normUsername(info.username);
      if ((u || null) !== (g.username ?? null)) {
        set.username = u || null;
        if (g.isPrimary) {
          const p = await Partner.findById(g.partnerId).select("telegramLink").lean();
          const expected = channelUsername(p?.telegramLink);
          set.linkMatched = expected ? u === expected : null;
        }
      }
    }
    if (Object.keys(set).length) await TelegramGroup.updateOne({ _id: g._id }, { $set: set });
  },
};

let current: Crm = mongoCrm;
export const crm = (): Crm => current;
export function setCrm(c: Crm | null): void {
  current = c ?? mongoCrm;
}
