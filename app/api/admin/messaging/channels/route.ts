import { scoped } from "@/lib/admin-route";
import { json } from "@/lib/http";
import { groupName, selectScope } from "@/lib/insights";
import { TelegramGroup } from "@/lib/models/TelegramGroup";

export const GET = scoped(async ({ scope }) => {
  const sel = await selectScope(scope, { subadmin: "", partner: "", channel: "", source: "" });
  const names = new Map(sel.partners.map((p) => [String(p._id), p.name]));
  const via = new Map((await TelegramGroup.find({ _id: { $in: sel.channels.map((c) => c._id) } }).select("platformBot managedBotId ownerAdminId").lean()).map((g) => [String(g._id), g]));
  return json({
    ok: true,
    channels: sel.channels.map((c) => {
      const g = via.get(String(c._id));
      return { id: String(c._id), title: c.title || c.chatId, username: c.username ?? null, partnerId: c.partnerId ? String(c.partnerId) : "", partner: names.get(String(c.partnerId)) ?? "", owner: groupName(scope, c.ownerKey), ownBot: !!g?.managedBotId, companyBot: g?.platformBot !== false, connectedAt: c.connectedAt.toISOString() };
    }),
  });
});
