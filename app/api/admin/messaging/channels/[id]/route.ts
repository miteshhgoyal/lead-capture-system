import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { fail, json, readJson } from "@/lib/http";
import { selectScope } from "@/lib/insights";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { isTeamChannel } from "@/lib/telegram/attach";
import { disconnectTelegramGroup } from "@/lib/telegram/disconnect";

const none = { subadmin: "", partner: "", channel: "", source: "" };
/** Only channels connected by a sub-admin or the admin are managed here; partners' channels stay with the partner. */
async function find({ params, scope }: ScopedCtx<{ id: string }>) {
  if (!isId(params.id)) return null;
  const sel = await selectScope(scope, { ...none, channel: params.id });
  const g = sel.channels.length ? await TelegramGroup.findOne({ _id: params.id, active: true }).lean() : null;
  return g && isTeamChannel(g) ? g : null;
}

/** Assigns the channel to a partner in scope (or to nobody). */
export const PATCH = scoped<{ id: string }>(async (c) => {
  const g = await find(c);
  if (!g) return fail(404, "Channel not found");
  const partnerId = ((await readJson(c.req)) as { partnerId?: unknown } | null)?.partnerId;
  if (partnerId && (!isId(partnerId) || !(await selectScope(c.scope, { ...none, partner: partnerId })).partners.length)) return fail(404, "Partner not found");
  await TelegramGroup.updateOne({ _id: g._id }, { $set: { partnerId: partnerId || null, isPrimary: false } });
  return json({ ok: true });
});

export const DELETE = scoped<{ id: string }>(async (c) => {
  const g = await find(c);
  if (!g) return fail(404, "Channel not found");
  const r = await disconnectTelegramGroup(String(g._id), "disconnected_by_admin");
  return r.ok ? json({ ok: true }) : fail(r.status, r.code === "leave_failed" ? "Telegram did not confirm that the bot left. Please try again." : r.message);
});
