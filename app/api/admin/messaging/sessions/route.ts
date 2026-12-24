import { z } from "zod";
import { scoped } from "@/lib/admin-route";
import { ownerFilter, ownerIdFor } from "@/lib/admin-scope";
import { fail, json, readJson } from "@/lib/http";
import { groupName } from "@/lib/insights";
import { TelegramSession } from "@/lib/models/ChannelStats";
import { hit } from "@/lib/rate-limit";
import { encryptionReady } from "@/lib/secret-box";
import { finishSignIn, mtprotoReady, startSignIn } from "@/lib/telegram/mtproto";

export const maxDuration = 60;

export const GET = scoped(async ({ scope }) => {
  const list = await TelegramSession.find({ ...ownerFilter(scope), status: { $in: ["active", "expired"] } }).sort({ createdAt: 1 }).lean();
  return json({
    ok: true, ready: encryptionReady() && mtprotoReady(),
    sessions: list.map((s) => ({ id: String(s._id), name: s.name || (s.username ? `@${s.username}` : "Telegram account"), phoneHint: s.phoneHint, owner: s.ownerAdminId ? groupName(scope, String(s.ownerAdminId)) : "Admin", status: s.status, lastSyncAt: s.lastSyncAt?.toISOString() ?? null, error: s.lastError ?? null })),
  });
});

const Body = z.union([z.object({ phone: z.string().max(30) }), z.object({ id: z.string().regex(/^[a-f0-9]{24}$/i), code: z.string().max(20).optional(), password: z.string().max(200).optional() })]);
/** { phone } sends a code; { id, code } and, with two-step verification, { id, password } finish the sign-in. */
export const POST = scoped(async ({ req, admin }) => {
  const b = Body.safeParse(await readJson(req));
  if (!b.success) return fail(400, "Invalid request");
  const start = "phone" in b.data;
  if (!(await hit(`tgsession_${start ? "start" : "finish"}_${admin.id}`, start ? 5 : 20, 3600)).ok) return fail(429, "Too many attempts. Try again later.");
  const r = "phone" in b.data ? await startSignIn(b.data.phone, ownerIdFor(admin)) : await finishSignIn(b.data.id, ownerIdFor(admin), b.data);
  return r.ok ? json({ ok: true, id: r.id, status: r.status }) : fail(r.status, r.error);
});
