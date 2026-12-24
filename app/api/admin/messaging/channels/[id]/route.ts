import { isId, scoped, type ScopedCtx } from "@/lib/admin-route";
import { fail, json, readJson } from "@/lib/http";
import { selectScope } from "@/lib/insights";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { leaveAs } from "@/lib/telegram/bots";

const none = { subadmin: "", partner: "", channel: "", source: "" };
/** Only channels a sub-admin's own bot is in are managed here; partners' channels stay with the partner and the admin. */
async function find({ params, scope }: ScopedCtx<{ id: string }>) {
  if (!isId(params.id)) return null;
  const sel = await selectScope(scope, { ...none, channel: params.id });
  return sel.channels.length ? TelegramGroup.findOne({ _id: params.id, managedBotId: { $ne: null } }).lean() : null;
}

/** Assigns the channel to a partner in scope (or to nobody). */
export const PATCH = scoped<{ id: string }>(async (c) => {
  const g = await find(c);
  if (!g) return fail(404, "Channel not found");
  if (g.platformBot !== false) return fail(409, "This channel was connected by its partner and can't be reassigned here.");
  const partnerId = ((await readJson(c.req)) as { partnerId?: unknown } | null)?.partnerId;
  if (partnerId && (!isId(partnerId) || !(await selectScope(c.scope, { ...none, partner: partnerId })).partners.length)) return fail(404, "Partner not found");
  await TelegramGroup.updateOne({ _id: g._id }, { $set: { partnerId: partnerId || null } });
  return json({ ok: true });
});

export const DELETE = scoped<{ id: string }>(async (c) => {
  const g = await find(c);
  if (!g) return fail(404, "Channel not found");
  try {
    await leaveAs(String(g.managedBotId), g.chatId);
  } catch {
    return fail(502, "Telegram did not confirm that the bot left. Please try again.");
  }
  await TelegramGroup.updateOne({ _id: g._id }, { $set: { managedBotId: null, ...(g.platformBot === false ? { active: false, disconnectedAt: new Date(), disconnectReason: "disconnected_by_admin", joinsTrackedSince: null } : {}) } });
  return json({ ok: true });
});
