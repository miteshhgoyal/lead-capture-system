import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { ownerFilter } from "@/lib/admin-scope";
import { fail, json } from "@/lib/http";
import { TelegramSession } from "@/lib/models/ChannelStats";
import { removeSession } from "@/lib/telegram/mtproto";
import { syncSession } from "@/lib/telegram/stats-sync";

export const maxDuration = 120;
const mine = ({ params, scope }: ScopedCtx<{ id: string }>) => (isId(params.id) ? TelegramSession.exists({ $and: [{ _id: params.id }, ownerFilter(scope)] } as never) : null);

/** Sync now. */
export const POST = scoped<{ id: string }>(async (c) => {
  if (!(await mine(c))) return fail(404, "Account not found");
  const r = await syncSession(c.params.id, { minGapMs: 3 * 60_000, budgetMs: 90_000 });
  return r.ok ? json({ ok: true, channels: r.channels }) : fail(409, r.error ?? "Could not sync");
});
export const DELETE = scoped<{ id: string }>(async (c) => {
  if (!(await mine(c))) return fail(404, "Account not found");
  await removeSession(c.params.id);
  return json({ ok: true });
});
