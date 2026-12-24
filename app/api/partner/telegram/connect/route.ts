import { randomBytes } from "node:crypto";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { partnerOr401 } from "@/lib/partner-auth";
import { hit } from "@/lib/rate-limit";
import { connectLink } from "@/bot";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { channelUsername } from "@/lib/telegram/links";
import { detectSession } from "@/lib/telegram/detect";

const SESSION_TTL_MS = 30 * 60 * 1000;
const BodySchema = z.object({ kind: z.enum(["primary", "extra"]).default("primary") }).default({ kind: "primary" });

/**
 * Starts a "connect Telegram channel" session and returns the link that opens the bot. Start
 * ties the request to the partner's Telegram account, then a button adds the bot to a channel as admin. Nothing has to be posted: when the bot is added, the webhook matches the
 * channel to this open session (see bot/chats.ts, bot/crm.ts) and GET below reports it.
 */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const partner = await partnerOr401();
  if (partner instanceof Response) return partner;

  const parsed = BodySchema.safeParse((await readJson(req)) ?? undefined);
  if (!parsed.success) return fail(400, "Invalid request");
  const { kind } = parsed.data;

  const rl = await hit(`tg_connect_${String(partner._id)}`, 20, 3600);
  if (!rl.ok) return fail(429, "Too many attempts. Try again later.");

  const token = randomBytes(16).toString("base64url");
  let url: string;
  try {
    url = await connectLink(token);
  } catch {
    return fail(503, "Telegram is not configured yet. Please contact the admin.");
  }

  await dbConnect();
  // One open session per partner and kind: older ones are closed so matching stays unambiguous.
  await ConnectToken.updateMany(
    { partnerId: partner._id, kind, usedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { expiresAt: new Date() } }
  );
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const s = await ConnectToken.create({ token, partnerId: partner._id, kind, expiresAt });

  return json({
    ok: true,
    session: String(s._id),
    kind,
    url,
    expiresAt: expiresAt.toISOString(),
    expectedUsername: kind === "primary" ? channelUsername(partner.telegramLink) : null,
  });
}

/** Status of a session the partner started: pending | connected | error | expired. Polled by the page. */
export async function GET(req: Request): Promise<Response> {
  const partner = await partnerOr401();
  if (partner instanceof Response) return partner;
  const id = new URL(req.url).searchParams.get("session") ?? "";
  if (!isValidObjectId(id)) return fail(400, "Invalid session");

  await dbConnect();
  let s = await ConnectToken.findOne({ _id: id, partnerId: partner._id }).lean();
  if (!s) return fail(404, "not_found");

  // Still waiting: ask Telegram ourselves whether the bot is now an admin of the channel.
  if (!s.usedAt && s.expiresAt > new Date()) {
    await detectSession(String(s._id));
    s = (await ConnectToken.findById(s._id).lean()) ?? s;
  }

  if (s.usedAt && s.groupId) {
    const g = await TelegramGroup.findById(s.groupId).select("title username isPrimary").lean();
    return json({ ok: true, status: "connected", channel: g ? { title: g.title, username: g.username ?? null, isPrimary: g.isPrimary } : null });
  }
  if (s.expiresAt <= new Date()) return json({ ok: true, status: "expired" });
  if (s.error) return json({ ok: true, status: "error", error: s.error, message: s.errorMessage ?? "That channel could not be connected.", at: s.errorAt?.toISOString() ?? null });
  return json({ ok: true, status: "pending", hint: s.checkMessage ?? null, hintCode: s.checkCode ?? null });
}
