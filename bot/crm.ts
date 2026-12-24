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
import type { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup, type TelegramChatType } from "@/lib/models/TelegramGroup";
import { attachChannel } from "@/lib/telegram/attach";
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
export type ConnectResult = { ok: true; partnerName: string; message: string } | { ok: false; error: string; message: string };

export interface Crm {
  isLinked(chatId: string): Promise<boolean>;
  connect(input: ConnectInput): Promise<ConnectResult>;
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
 * Matches a chat to a partner who has an open "Connect" session (started in the portal), in this order:
 *   1. the one-time token (group links)
 *   2. the channel @username equals a partner's landing-page Telegram link
 *   3. the Telegram user who added the bot connected that partner's channel before
 *   4. there is exactly one open session (private invite-link channels cannot be matched otherwise)
 *   5. no session, but exactly one partner's landing page links to this @username
 * attachChannel() then applies the CRM rules (channels only; landing-page channel must match the landing link).
 */
async function connect(input: ConnectInput): Promise<ConnectResult> {
  await dbConnect();
  const now = new Date();
  const username = normUsername(input.username);
  const addedBy = input.addedBy ? String(input.addedBy) : "";
  const token = input.token ?? "";

  const existing = await TelegramGroup.findOne({ chatId: input.chatId, active: true, partnerId: { $ne: null }, platformBot: { $ne: false } }).select("partnerId").lean();
  if (existing && !token) {
    const owner = await Partner.findById(existing.partnerId).select("name isActive").lean();
    if (owner?.isActive) return { ok: true, partnerName: owner.name, message: `Already connected to ${owner.name}.` };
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

    let pick: Session | undefined;
    if (username) {
      const same = open.filter((s) => channelUsername(of(s).telegramLink) === username);
      pick = same.find((s) => (s.kind ?? "primary") === "primary") ?? same[0];
    }
    if (!pick && addedBy) pick = open.find((s) => of(s).telegramUserId === addedBy);
    if (!pick && new Set(open.map((s) => String(s.partnerId))).size === 1) pick = open[0];
    if (pick) {
      session = pick;
      partner = of(pick);
    }
  }

  if (!partner && username) {
    const owners = (await Partner.find({ isActive: true, telegramLink: { $regex: `(^@|/)${username}(/|\\?|#|$)`, $options: "i" } })
      .select(PARTNER_FIELDS)
      .lean()) as PartnerLite[];
    const exact = owners.filter((p) => channelUsername(p.telegramLink) === username);
    if (exact.length === 1) partner = exact[0];
  }

  if (!partner) {
    return { ok: false, error: "no_session", message: "Open the partner portal and press Connect first, then add the bot again." };
  }
  const r = await attachChannel(partner, session, {
    chatId: input.chatId,
    chatType: input.chatType,
    title: input.title,
    username: username || null,
    addedBy: addedBy || undefined,
    addedByName: input.addedByName || undefined,
    via: "bot",
  });
  return r.ok ? { ok: true, partnerName: partner.name, message: r.message } : { ok: false, error: r.error, message: r.message };
}

export const mongoCrm: Crm = {
  async isLinked(chatId) {
    await dbConnect();
    return !!(await TelegramGroup.exists({ chatId, active: true, platformBot: { $ne: false } }));
  },
  connect,
  record: (update) => recordUpdate("platform", null, update),
  async removed(chatId, reason) {
    await dbConnect();
    // A sub-admin's own bot may still be in the channel: then only the company bot is gone.
    const kept = await TelegramGroup.updateOne({ chatId, active: true, managedBotId: { $ne: null } }, { $set: { platformBot: false } });
    if (kept.matchedCount) return;
    await TelegramGroup.updateOne({ chatId, active: true }, { $set: { active: false, disconnectedAt: new Date(), disconnectReason: reason, joinsTrackedSince: null } });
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
