import { createHmac, timingSafeEqual } from "node:crypto";
import type { Types } from "mongoose";
import { json } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup, type TelegramChatType } from "@/lib/models/TelegramGroup";
import { channelUsername, normUsername } from "@/lib/telegram/links";
import { attachChannel } from "@/lib/telegram/attach";

const MAX_SKEW_SEC = 300;

function validSignature(raw: string, header: string | null): boolean {
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!secret) return false;
  const given = (header ?? "").trim().replace(/^sha256=/i, "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(given)) return false;
  const expected = createHmac("sha256", secret).update(raw, "utf8").digest();
  return timingSafeEqual(Buffer.from(given, "hex"), expected);
}

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** Events from the Telegram bot (docs/CRM_INTEGRATION.md). Signed with CRM_WEBHOOK_SECRET over the raw body. */
export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-signature"))) return json({ ok: false, error: "bad_signature" }, 401);

  let body: { event?: unknown; data?: Record<string, unknown>; ts?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const ts = Number(body.ts);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > MAX_SKEW_SEC) return json({ ok: false, error: "stale" }, 400);
  const data = body.data ?? {};

  await dbConnect();

  switch (body.event) {
    case "channel_added":
    case "channel_connected":
    case "group_connected":
      return chatConnected(data);

    case "channel_removed":
    case "group_removed": {
      const chatId = str(data.chat_id);
      if (chatId) {
        // The partner sees the channel as disconnected on their Telegram page; sends refuse inactive channels.
        await TelegramGroup.updateOne(
          { chatId, active: true },
          { $set: { active: false, disconnectedAt: new Date(), disconnectReason: "removed_from_group" } }
        );
      }
      return json({ ok: true });
    }

    case "channel_updated": {
      // Title / username changed in Telegram: keep our copy fresh (and re-check the landing-page match).
      const chatId = str(data.chat_id);
      if (chatId) {
        const g = await TelegramGroup.findOne({ chatId }).select("partnerId isPrimary").lean();
        if (g) {
          const username = normUsername(data.username);
          const set: Record<string, unknown> = {};
          if (str(data.title)) set.title = str(data.title);
          if (data.username !== undefined) set.username = username;
          if (g.isPrimary && data.username !== undefined) {
            const p = await Partner.findById(g.partnerId).select("telegramLink").lean();
            const expected = channelUsername(p?.telegramLink);
            set.linkMatched = expected ? username === expected : null;
          }
          if (Object.keys(set).length) await TelegramGroup.updateOne({ _id: g._id }, { $set: set });
        }
      }
      return json({ ok: true });
    }

    case "group_migrated": {
      const oldId = str(data.old_chat_id);
      const newId = str(data.new_chat_id);
      if (oldId && newId && oldId !== newId) {
        // Deliveries point at the group document, not the chat id, so they follow the migration.
        const clash = await TelegramGroup.exists({ chatId: newId });
        if (clash) console.warn("[telegram] group_migrated: new chat id already stored, keeping both records");
        else await TelegramGroup.updateOne({ chatId: oldId }, { $set: { chatId: newId } });
      }
      return json({ ok: true });
    }

    default:
      return json({ ok: true, ignored: true });
  }
}

const CHAT_TYPES = new Set<TelegramChatType>(["channel", "group", "supergroup"]);

type Session = { _id: Types.ObjectId; partnerId: Types.ObjectId; kind?: "primary" | "extra"; createdAt: Date };
type PartnerLite = { _id: Types.ObjectId; name: string; isActive: boolean; telegramLink: string; telegramUserId?: string };

/**
 * The bot was added to a chat as an admin (`channel_added`, or the older `channel_connected` /
 * `group_connected`). Nothing is posted in the channel: the chat is matched to a partner who has an
 * open "Connect" session (started in the portal in the last 30 minutes), in this order:
 *   1. data.token, when an older bot still sends one
 *   2. the channel @username equals a partner's landing-page Telegram link
 *   3. the Telegram user who added the bot is the one who connected that partner's channel before
 *   4. there is exactly one open session (private invite-link channels cannot be matched otherwise)
 * Rules: channels only; the landing-page ("primary") channel must match the landing link when it is public.
 */
async function chatConnected(data: Record<string, unknown>): Promise<Response> {
  const chatId = str(data.chat_id);
  if (!chatId) return json({ ok: false, error: "bad_request" });
  const rawType = str(data.chat_type).toLowerCase() as TelegramChatType;
  const chatType: TelegramChatType = CHAT_TYPES.has(rawType) ? rawType : "group";
  const username = normUsername(data.username);
  const addedBy = str(data.added_by_user_id) || str(data.telegram_user_id);
  const addedByName = str(data.added_by_username) || str(data.telegram_username);
  const token = str(data.token);
  const now = new Date();

  // Webhook retry for a chat we already connected: same answer.
  const existing = await TelegramGroup.findOne({ chatId, active: true }).select("partnerId").lean();
  if (existing && !token) {
    const owner = await Partner.findById(existing.partnerId).select("name isActive").lean();
    if (owner?.isActive) return json({ ok: true, influencer_name: owner.name, message: `Already connected to ${owner.name}.` });
  }

  const sessions = (await ConnectToken.find({ usedAt: null, expiresAt: { $gt: now } }).sort({ createdAt: -1 }).limit(500).lean()) as Session[];
  const partners = (await Partner.find({ _id: { $in: sessions.map((s) => s.partnerId) }, isActive: true })
    .select("name isActive telegramLink telegramUserId")
    .lean()) as PartnerLite[];
  const pById = new Map(partners.map((p) => [String(p._id), p]));
  const open = sessions.filter((s) => pById.has(String(s.partnerId)));

  let session: Session | null = null;
  let partner: PartnerLite | null = null;
  const pick = (s: Session | undefined) => {
    if (s && !session) {
      session = s;
      partner = pById.get(String(s.partnerId)) ?? null;
    }
  };

  if (token) {
    const t = await ConnectToken.findOne({ token }).lean();
    if (t && !t.usedAt && t.expiresAt > now) {
      const p = (await Partner.findById(t.partnerId).select("name isActive telegramLink telegramUserId").lean()) as PartnerLite | null;
      if (p?.isActive) {
        session = t as Session;
        partner = p;
      }
    }
  }
  if (username) {
    const same = open.filter((s) => channelUsername(pById.get(String(s.partnerId))!.telegramLink) === username);
    pick(same.find((s) => (s.kind ?? "primary") === "primary") ?? same[0]);
  }
  if (addedBy) pick(open.find((s) => pById.get(String(s.partnerId))!.telegramUserId === addedBy));
  if (new Set(open.map((s) => String(s.partnerId))).size === 1) pick(open[0]);

  // No open session, but this is exactly one partner's landing-page channel: only its admins can add the bot, so connect it.
  if (!partner && username) {
    const owners = (await Partner.find({ isActive: true, telegramLink: { $regex: `(^@|/)${username}(/|\\?|#|$)`, $options: "i" } })
      .select("name isActive telegramLink telegramUserId")
      .lean()) as PartnerLite[];
    const exact = owners.filter((p) => channelUsername(p.telegramLink) === username);
    if (exact.length === 1) partner = exact[0];
  }

  if (!partner) {
    return json({ ok: false, error: "no_session", message: "Open the partner portal and press Connect first, then add the bot again." });
  }
  const p: PartnerLite = partner;
  const s: Session | null = session;

  const r = await attachChannel(p, s, { chatId, chatType, title: str(data.title), username, addedBy, addedByName });
  if (!r.ok) return json({ ok: false, error: r.error, message: r.message, ...(r.expectedUsername ? { expected_username: r.expectedUsername } : {}) });
  return json({ ok: true, influencer_name: p.name, message: r.message });
}
