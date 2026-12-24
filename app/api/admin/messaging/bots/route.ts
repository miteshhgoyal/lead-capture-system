import { scoped } from "@/lib/admin-route";
import { ownerFilter, ownerIdFor } from "@/lib/admin-scope";
import { fail, json, readJson } from "@/lib/http";
import { groupName } from "@/lib/insights";
import { ManagedBot, TelegramSubscriber } from "@/lib/models/Messaging";
import { hit } from "@/lib/rate-limit";
import { encryptionReady } from "@/lib/secret-box";
import { botUsernameFor, connectBot, PLATFORM } from "@/lib/telegram/bots";

/** Bots in scope. Tokens and webhook secrets are never selected, so they can't leak from here. */
export const GET = scoped(async ({ scope }) => {
  const bots = await ManagedBot.find({ ...ownerFilter(scope), active: true }).sort({ createdAt: 1 }).lean();
  const n = new Map((await TelegramSubscriber.aggregate<{ _id: string; n: number }>([{ $match: { status: "active", botKey: { $in: [...bots.map((b) => String(b._id)), ...(scope.all ? [PLATFORM] : [])] } } }, { $group: { _id: "$botKey", n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
  const company = scope.all ? await botUsernameFor(PLATFORM) : null;
  return json({
    ok: true, encryptionReady: encryptionReady(),
    bots: [
      ...(company ? [{ id: PLATFORM, username: company, name: "Company bot", owner: "Admin", ok: true, error: null, subscribers: n.get(PLATFORM) ?? 0, mine: false }] : []),
      ...bots.map((b) => ({ id: String(b._id), username: b.username, name: b.name, owner: b.ownerAdminId ? groupName(scope, String(b.ownerAdminId)) : "Admin", ok: b.webhookOk, error: b.lastError ?? null, subscribers: n.get(String(b._id)) ?? 0, mine: String(b.ownerAdminId ?? "") === String(scope.selfId ?? "") })),
    ],
  });
});

export const POST = scoped(async ({ req, admin }) => {
  if (!(await hit(`botconnect_${admin.id}`, 10, 3600)).ok) return fail(429, "Too many attempts. Try again later.");
  const token = ((await readJson(req)) as { token?: unknown } | null)?.token;
  if (typeof token !== "string") return fail(400, "Paste the bot token");
  const r = await connectBot(token, ownerIdFor(admin), admin.email);
  return r.ok ? json({ ok: true, id: r.id, username: r.username, warning: r.warning }) : fail(r.status, r.error);
});
