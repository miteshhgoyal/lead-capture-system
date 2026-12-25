import { scoped } from "@/lib/admin-route";
import { ownerKeyOf, partnerFilter, sourceOf } from "@/lib/admin-scope";
import { APP_TZ, APP_TZ_LABEL } from "@/lib/app-time";
import { dbConnect } from "@/lib/db";
import { json } from "@/lib/http";
import { selectScope } from "@/lib/insights";
import { Partner } from "@/lib/models/Partner";

/** Choices for every filter: only what this viewer may see. */
export const GET = scoped(async ({ scope, admin }) => {
  await dbConnect();
  const teamIds = new Set(scope.team.map((m) => m.id));
  const [partners, sel] = await Promise.all([
    Partner.find(partnerFilter(scope)).select("name slug createdBy createdByAdminId").sort({ name: 1 }).lean(),
    selectScope(scope, { subadmin: "", partner: "", channel: "", source: "" }),
  ]);
  return json({
    ok: true,
    viewer: { all: scope.all, selfId: scope.selfId, name: admin.name || admin.email },
    timezone: { id: APP_TZ, label: APP_TZ_LABEL },
    subadmins: scope.team.map((m) => ({ id: m.id, name: m.id === scope.selfId ? `${m.name} (you)` : m.name, parentId: m.parentId, isActive: m.isActive })),
    partners: partners.map((p) => {
      const owner = ownerKeyOf(p, teamIds);
      return { id: String(p._id), name: p.name, slug: p.slug, owner, source: sourceOf(owner) };
    }),
    channels: sel.channels.map((c) => ({ id: String(c._id), title: c.title || c.chatId, partnerId: c.partnerId ? String(c.partnerId) : "", owner: c.ownerKey })),
    sources: scope.all ? [{ value: "subadmin", label: "From sub-admins" }, { value: "admin", label: "Admin's own" }, { value: "self", label: "Self-registered" }] : [{ value: "subadmin", label: "From sub-admins" }],
  });
}, { cacheSeconds: 30 });
