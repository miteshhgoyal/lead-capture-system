import { scoped } from "@/lib/admin-route";
import { groupName } from "@/lib/insights";
import { fail, json, readJson } from "@/lib/http";
import { AudienceSchema } from "@/lib/messaging-view";
import { countRecipients, resolveAudience } from "@/lib/telegram/messages";

/** How many people and channels an audience reaches right now. */
export const POST = scoped(async ({ req, scope }) => {
  const a = AudienceSchema.safeParse(await readJson(req));
  if (!a.success) return fail(400, a.error.issues[0]?.message ?? "Invalid audience");
  const c = countRecipients(await resolveAudience(scope, a.data));
  return json({ ok: true, total: c.total, users: c.users, channels: c.channels, groups: Object.entries(c.byGroup).map(([id, n]) => ({ id, name: groupName(scope, id), n })) });
});
