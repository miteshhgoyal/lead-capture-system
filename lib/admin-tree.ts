import { dbConnect } from "./db";
import { descendantsOf, loadTeam } from "./admin-scope";
import { Partner } from "./models/Partner";
import { Lead } from "./models/Lead";
import { AdminUser } from "./models/AdminUser";
import { getRevenueForPartners, shareOf } from "./partner-revenue";
import { cacheDel, cacheWrap } from "./redis";

export interface TreePartner {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  leads: number;
  leads30d: number;
  revenue: number;
  payingCustomers: number;
  sharePercent: number;
  share: number;
}

export interface TreeTotals {
  partners: number;
  activePartners: number;
  leads: number;
  leads30d: number;
  revenue: number;
  payingCustomers: number;
  partnerShare: number;
}

export type TreeNodeKind = "subadmin" | "admin" | "self-signup" | "deleted";

export interface TreeNode {
  key: string;
  kind: TreeNodeKind;
  name: string;
  adminId?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
  phone?: string;
  /** Sub-admin this one reports to (null = the admin). */
  parentId?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  totals: TreeTotals;
  partners: TreePartner[];
}

export interface AdminTree {
  revenueAvailable: boolean;
  totals: TreeTotals;
  nodes: TreeNode[];
}

const TREE_KEY = "admin:tree:all";
const emptyTotals = (): TreeTotals => ({ partners: 0, activePartners: 0, leads: 0, leads30d: 0, revenue: 0, payingCustomers: 0, partnerShare: 0 });

function add(t: TreeTotals, p: TreePartner): void {
  t.partners += 1;
  if (p.isActive) t.activePartners += 1;
  t.leads += p.leads;
  t.leads30d += p.leads30d;
  t.revenue += p.revenue;
  t.payingCustomers += p.payingCustomers;
  t.partnerShare += p.share;
}

export async function invalidateAdminTree(): Promise<void> {
  await cacheDel(TREE_KEY);
}

/**
 * Who created which partner, and what each creator's tree is worth. Depth is fixed: sub-admin -> partners.
 * Groups: one row per sub-admin, one "Admin" row (the single admin, incl. partners from before creators
 * were tracked) and "Self sign-up" (open sign-up on `/`). Cached 30 s.
 */
export async function buildAdminTree(): Promise<AdminTree> {
  return cacheWrap<AdminTree>(TREE_KEY, 30, async () => {
    await dbConnect();
    const since30 = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const [partners, admins, leadStats] = await Promise.all([
      Partner.find({}).select("name slug isActive createdAt createdBy createdByAdminId sharePercent").sort({ createdAt: -1 }).lean(),
      AdminUser.find({}).select("name email role isActive phone lastLoginAt createdAt createdById").sort({ createdAt: 1 }).lean(),
      Lead.aggregate<{ _id: string; total: number; last30: number }>([
        { $match: { partnerSlug: { $ne: "direct" } } },
        { $group: { _id: "$partnerSlug", total: { $sum: 1 }, last30: { $sum: { $cond: [{ $gte: ["$createdAt", since30] }, 1, 0] } } } },
      ]),
    ]);
    const revenue = await getRevenueForPartners(partners);
    const leadMap = new Map(leadStats.map((s) => [s._id, s]));

    const nodes = new Map<string, TreeNode>();
    const subadminIds = new Set<string>();
    for (const a of admins) {
      if (a.role !== "subadmin") continue;
      subadminIds.add(String(a._id));
      nodes.set(`admin:${a._id}`, {
        key: `admin:${a._id}`,
        kind: "subadmin",
        adminId: String(a._id),
        name: a.name || a.email,
        email: a.email,
        role: a.role,
        isActive: a.isActive !== false,
        phone: a.phone ?? "",
        parentId: a.createdById && admins.some((x) => x.role === "subadmin" && String(x._id) === String(a.createdById)) ? String(a.createdById) : null,
        lastLoginAt: a.lastLoginAt ? new Date(a.lastLoginAt).toISOString() : null,
        createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : null,
        totals: emptyTotals(),
        partners: [],
      });
    }
    const special = (key: string, kind: TreeNodeKind, name: string): TreeNode => {
      let n = nodes.get(key);
      if (!n) {
        n = { key, kind, name, totals: emptyTotals(), partners: [] };
        nodes.set(key, n);
      }
      return n;
    };
    special("admin", "admin", "Admin");
    special("self-signup", "self-signup", "Self sign-up (open on /)");

    const totals = emptyTotals();
    for (const p of partners) {
      const st = leadMap.get(p.slug);
      const rev = revenue.byPartner.get(String(p._id));
      const sharePercent = p.sharePercent ?? 0;
      const tp: TreePartner = {
        id: String(p._id),
        name: p.name,
        slug: p.slug,
        isActive: p.isActive !== false,
        createdAt: new Date(p.createdAt).toISOString(),
        leads: st?.total ?? 0,
        leads30d: st?.last30 ?? 0,
        revenue: rev?.totalRevenue ?? 0,
        payingCustomers: rev?.payingCustomers ?? 0,
        sharePercent,
        share: shareOf(rev?.totalRevenue ?? 0, sharePercent),
      };
      let node: TreeNode;
      const creator = p.createdByAdminId ? String(p.createdByAdminId) : "";
      if (creator && subadminIds.has(creator)) {
        node = nodes.get(`admin:${creator}`)!;
      } else if (p.createdBy === "self-signup") {
        node = special("self-signup", "self-signup", "Self sign-up (open on /)");
      } else if (creator && !admins.some((a) => String(a._id) === creator)) {
        // Only possible for rows from before delete protection existed.
        node = special("deleted", "deleted", "Removed sub-admin");
      } else {
        node = special("admin", "admin", "Admin");
      }
      node.partners.push(tp);
      add(node.totals, tp);
      add(totals, tp);
    }

    const order: Record<TreeNodeKind, number> = { subadmin: 0, admin: 1, "self-signup": 2, deleted: 3 };
    const list = [...nodes.values()].sort((a, b) => order[a.kind] - order[b.kind] || b.totals.revenue - a.totals.revenue || b.totals.partners - a.totals.partners);
    return { revenueAvailable: revenue.available, totals, nodes: list };
  });
}

/** A sub-admin's own team: themselves first, then every sub-admin below them. */
export async function buildAdminSubtree(adminId: string): Promise<AdminTree> {
  const [tree, team] = await Promise.all([buildAdminTree(), loadTeam()]);
  const ids = descendantsOf(adminId, team);
  const nodes = tree.nodes.filter((n) => n.adminId && ids.has(n.adminId)).sort((a, b) => Number(b.adminId === adminId) - Number(a.adminId === adminId));
  const totals = emptyTotals();
  for (const n of nodes) for (const p of n.partners) add(totals, p);
  return { revenueAvailable: tree.revenueAvailable, totals, nodes };
}
