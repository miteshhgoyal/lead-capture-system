import { randomBytes } from "node:crypto";
import { z } from "zod";
import { connectLink } from "@/bot";
import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { ownerIdFor } from "@/lib/admin-scope";
import { fail, json, readJson } from "@/lib/http";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { hit } from "@/lib/rate-limit";
import { checkTeamChannel } from "@/lib/telegram/detect";

const TTL_MS = 30 * 60_000;
/** Only the account that started a request can see or use it. */
const own = ({ admin }: Pick<ScopedCtx<unknown>, "admin">, id: string) => ConnectToken.findOne({ _id: id, kind: "team", ownerAdminId: ownerIdFor(admin) }).lean();

/** Starts connecting a channel with the company bot: returns the link that opens the bot. */
export const POST = scoped(async ({ admin }) => {
  if (!(await hit(`tg_connect_team_${admin.id}`, 30, 3600)).ok) return fail(429, "Too many attempts. Try again later.");
  const token = randomBytes(16).toString("base64url");
  let url: string;
  try {
    url = await connectLink(token);
  } catch {
    return fail(503, "The company bot is not set up yet. Please contact the admin.");
  }
  const s = await ConnectToken.create({ token, kind: "team", ownerAdminId: ownerIdFor(admin), expiresAt: new Date(Date.now() + TTL_MS) });
  return json({ ok: true, session: String(s._id), url });
});

/** ?session= : pending | started (bot opened) | connected | error | expired */
export const GET = scoped(async (c) => {
  const id = c.sp.get("session");
  const s = isId(id) ? await own(c, id) : null;
  if (!s) return fail(404, "Request not found");
  if (s.usedAt && s.groupId) return json({ ok: true, status: "connected", title: (await TelegramGroup.findById(s.groupId).select("title").lean())?.title ?? "" });
  if (s.expiresAt <= new Date()) return json({ ok: true, status: "expired" });
  if (s.error) return json({ ok: true, status: "error", message: s.errorMessage });
  return json({ ok: true, status: s.telegramUserId ? "started" : "pending" });
});

/** The bot is in the channel already: check that public channel by name. */
export const PUT = scoped(async (c) => {
  const b = z.object({ session: z.string(), username: z.string().trim().min(3).max(100) }).safeParse(await readJson(c.req));
  if (!b.success) return fail(400, "Enter the channel's @username");
  if (!(await hit(`tg_check_team_${c.admin.id}`, 30, 600)).ok) return fail(429, "Too many attempts. Try again later.");
  const s = isId(b.data.session) ? await own(c, b.data.session) : null;
  if (!s || s.usedAt || s.expiresAt <= new Date()) return fail(410, "This request has expired. Press Connect again.");
  const r = await checkTeamChannel(s, b.data.username);
  return r.ok ? json({ ok: true, message: r.message }) : fail(409, r.message);
});
