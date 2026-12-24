import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { ownerFilter } from "@/lib/admin-scope";
import { fail, json } from "@/lib/http";
import { ManagedBot } from "@/lib/models/Messaging";
import { disconnectBot, reconnectBot } from "@/lib/telegram/bots";

const mine = ({ params, scope }: ScopedCtx<{ id: string }>) => (isId(params.id) ? ManagedBot.exists({ $and: [{ _id: params.id }, ownerFilter(scope), { active: true }] } as never) : null);

export const POST = scoped<{ id: string }>(async (c) => {
  if (!(await mine(c))) return fail(404, "Bot not found");
  const r = await reconnectBot(c.params.id);
  return r.ok ? json({ ok: true }) : fail(502, r.error ?? "Could not connect");
});
export const DELETE = scoped<{ id: string }>(async (c) => {
  if (!(await mine(c))) return fail(404, "Bot not found");
  await disconnectBot(c.params.id);
  return json({ ok: true });
});
