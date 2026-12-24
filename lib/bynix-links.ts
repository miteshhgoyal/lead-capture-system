/**
 * Which Bynix account-opening link a partner is sent to: the nearest one going up the team tree,
 * starting at the sub-admin who owns the partner, and the admin's link (Settings) at the end.
 * On each level an admin override wins over the sub-admin's own link. Deactivated sub-admins are skipped.
 */
import { dbConnect } from "./db";
import { AdminUser, type IBynixLinkSetting } from "./models/AdminUser";
import { getSettings } from "./settings";

export interface BynixNode {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
  link: IBynixLinkSetting | null;
}
export interface ResolvedBynix {
  url: string;
  /** "admin" or the sub-admin id whose link it is. */
  owner: string;
  ownerName: string;
}

/** Domains a Bynix link may use: the domain of the admin's link in Settings. */
export function bynixDomains(adminUrl: string): string[] {
  try {
    return [new URL(adminUrl).hostname.toLowerCase().replace(/^www\./, "")];
  } catch {
    return [];
  }
}

export function checkBynixUrl(raw: unknown, domains: string[]): { ok: true; url: string } | { ok: false; error: string } {
  const s = String(raw ?? "").trim();
  if (!s) return { ok: false, error: "Paste your Bynix link" };
  if (s.length > 500 || /\s/.test(s)) return { ok: false, error: "That link is not valid" };
  if (!domains.length) return { ok: false, error: "Bynix links can't be checked yet. Ask the admin to set the Bynix sign-up link in Settings first." };
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: "Enter the full link, starting with https://" };
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return { ok: false, error: "The link must be a plain https:// address" };
  const host = u.hostname.toLowerCase();
  if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) return { ok: false, error: `Only Bynix links are allowed (${domains.join(", ")})` };
  return { ok: true, url: u.toString() };
}

export function resolveBynix(startId: string | null, nodes: BynixNode[], adminUrl: string): ResolvedBynix | null {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  for (let id = startId; id && !seen.has(id); ) {
    seen.add(id);
    const n = byId.get(id);
    if (!n) break;
    const url = n.link?.overrideUrl || n.link?.url;
    if (url && n.isActive) return { url, owner: n.id, ownerName: n.name };
    id = n.parentId;
  }
  return adminUrl ? { url: adminUrl, owner: "admin", ownerName: "Admin" } : null;
}

export async function loadBynixNodes(): Promise<{ nodes: BynixNode[]; adminUrl: string }> {
  await dbConnect();
  const [rows, settings] = await Promise.all([AdminUser.find({ role: "subadmin" }).select("name email createdById isActive bynixLink").lean(), getSettings()]);
  const ids = new Set(rows.map((r) => String(r._id)));
  return {
    adminUrl: settings.bynixSignupUrl?.trim() ?? "",
    nodes: rows.map((r) => ({
      id: String(r._id),
      name: r.name || r.email,
      parentId: r.createdById && ids.has(String(r.createdById)) ? String(r.createdById) : null,
      isActive: r.isActive !== false,
      link: r.bynixLink ?? null,
    })),
  };
}

/** The link for a partner (or anything else a sub-admin owns). null = nobody set one. */
export async function bynixLinkFor(ownerAdminId: unknown): Promise<ResolvedBynix | null> {
  const { nodes, adminUrl } = await loadBynixNodes();
  return resolveBynix(ownerAdminId ? String(ownerAdminId) : null, nodes, adminUrl);
}
