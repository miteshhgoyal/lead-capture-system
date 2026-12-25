import { z } from "zod";
import { scoped } from "@/lib/admin-route";
import { parseRange } from "@/lib/app-time";
import { bynixDomains, checkBynixUrl, loadBynixNodes, resolveBynix } from "@/lib/bynix-links";
import { fail, json, readJson } from "@/lib/http";
import { AdminUser } from "@/lib/models/AdminUser";
import { BynixSignup, LinkClick } from "@/lib/models/Tracking";
import { tableResponse } from "@/lib/tables";

/** Bynix links in scope: own link, override, what is used now, clicks and sign-ups per link. */
export const GET = scoped(async ({ sp, scope }) => {
  const { range, previous } = parseRange(sp);
  const { nodes, adminUrl } = await loadBynixNodes();
  const owners = [...scope.team.map((m) => m.id), ...(scope.all ? ["admin"] : [])];
  const stats = async (r: typeof range) => {
    const at = { $gte: r.start, $lt: r.end };
    const [clicks, signups] = await Promise.all([
      LinkClick.aggregate<{ _id: string; clicks: number; unique: number }>([
        { $match: { kind: "bynix", linkOwner: { $in: owners }, at } },
        { $group: { _id: { o: "$linkOwner", v: "$visitor" }, n: { $sum: 1 } } },
        { $group: { _id: "$_id.o", clicks: { $sum: "$n" }, unique: { $sum: 1 } } },
      ]),
      BynixSignup.aggregate<{ _id: string; n: number }>([{ $match: { linkOwner: { $in: owners }, at } }, { $group: { _id: "$linkOwner", n: { $sum: 1 } } }]),
    ]);
    return { c: new Map(clicks.map((x) => [x._id, x])), s: new Map(signups.map((x) => [x._id, x.n])) };
  };
  const [now, before] = await Promise.all([stats(range), stats(previous)]);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const row = (id: string, name: string) => {
    const n = byId.get(id);
    const used = id === "admin" ? (adminUrl ? { url: adminUrl, owner: "admin", ownerName: "Admin" } : null) : resolveBynix(id, nodes, adminUrl);
    // A sub-admin sees which link is used, but not whose it is when that person is above them.
    const from = !used ? "none" : used.owner === id ? (n?.link?.overrideUrl ? "override" : "own") : used.owner === "admin" ? "admin" : "parent";
    const known = used && (scope.all || owners.includes(used.owner));
    return {
      id, name, isSelf: id === scope.selfId, isActive: n?.isActive ?? true, ownUrl: id === "admin" ? adminUrl : (n?.link?.url ?? ""), overrideUrl: n?.link?.overrideUrl ?? "",
      updatedAt: (n?.link?.overrideUrl ? n.link.overrideAt : n?.link?.updatedAt) ?? null, effectiveUrl: used?.url ?? "", from, fromName: known ? used.ownerName : "",
      clicks: now.c.get(id)?.clicks ?? 0, uniqueClicks: now.c.get(id)?.unique ?? 0, signups: now.s.get(id) ?? 0,
      previous: { clicks: before.c.get(id)?.clicks ?? 0, signups: before.s.get(id) ?? 0 },
    };
  };
  const rows = [...(scope.all ? [row("admin", "Admin (default for everyone)")] : []), ...scope.team.map((m) => row(m.id, m.name))];
  return tableResponse(rows, sp, {
    search: (r) => [r.name, r.effectiveUrl],
    defaultSort: "clicks",
    sort: { name: (r) => r.name, clicks: (r) => r.clicks, signups: (r) => r.signups, from: (r) => r.from },
    csv: {
      name: `bynix_links_${range.from}_${range.to}`,
      columns: [["Name", (r) => r.name], ["Own link", (r) => r.ownUrl], ["Admin override", (r) => r.overrideUrl], ["Link in use", (r) => r.effectiveUrl], ["Taken from", (r) => r.from], ["Clicks", (r) => r.clicks], ["Unique clicks", (r) => r.uniqueClicks], ["Attributed sign-ups", (r) => r.signups]],
    },
  }, { self: scope.selfId ? row(scope.selfId, "") : null, domains: bynixDomains(adminUrl) });
}, { cacheSeconds: 30 });

const Body = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/i), url: z.string().max(600), override: z.boolean().default(false) });

/** Saves a link; an empty url resets it. Sub-admins change their own link only; the admin any link, or an override. */
export const PUT = scoped(async ({ req, admin, scope }) => {
  const body = Body.safeParse(await readJson(req));
  if (!body.success) return fail(400, "Invalid request");
  const { id, url, override } = body.data;
  if (!scope.all && (id !== scope.selfId || override)) return fail(403, "You can only change your own Bynix link.");
  if (!scope.team.some((m) => m.id === id)) return fail(404, "Sub-admin not found");

  let clean: string | null = null;
  if (url.trim()) {
    const { adminUrl } = await loadBynixNodes();
    const r = checkBynixUrl(url, bynixDomains(adminUrl));
    if (!r.ok) return fail(400, r.error);
    clean = r.url;
  }
  const user = await AdminUser.findOne({ _id: id, role: "subadmin" });
  if (!user) return fail(404, "Sub-admin not found");
  const now = new Date();
  const old = user.toObject().bynixLink ?? {};
  user.set("bynixLink", override ? { ...old, overrideUrl: clean, overrideAt: clean ? now : null, overrideBy: clean ? admin.email : null } : { ...old, url: clean, updatedAt: now, updatedBy: admin.email });
  await user.save();
  return json({ ok: true });
});
