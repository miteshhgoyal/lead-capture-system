import { isValidObjectId, Types } from "mongoose";
import { dbConnect } from "./db";
import { AdminUser } from "./models/AdminUser";
import { Partner } from "./models/Partner";
import type { AdminClaims } from "./admin-token";

/**
 * Who may see what. The team is a tree: AdminUser.createdById is the parent, Partner.createdByAdminId the owner.
 *   full admin  everything
 *   trader      nothing here: they only have the AI broadcasts
 *   sub-admin   themselves, every sub-admin below them (any depth) and the partners all of those own
 * Every sub-admin facing query goes through this file.
 */

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  /** Sub-admin this one reports to; null = directly under the admin. */
  parentId: string | null;
  isActive: boolean;
}

export interface AdminScope {
  /** Full admin: no restriction. */
  all: boolean;
  /** The viewer's own sub-admin id; null for full admins. */
  selfId: string | null;
  /** Sub-admins in scope, the viewer included. */
  team: TeamMember[];
}

/** `rootId` and everyone below it. Safe against loops in bad data. */
export function descendantsOf(rootId: string, team: TeamMember[]): Set<string> {
  const children = new Map<string, string[]>();
  for (const m of team) if (m.parentId) children.set(m.parentId, [...(children.get(m.parentId) ?? []), m.id]);
  const seen = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length) {
    for (const c of children.get(queue.pop()!) ?? []) {
      if (seen.has(c)) continue;
      seen.add(c);
      queue.push(c);
    }
  }
  return seen;
}

/** Every sub-admin account with its parent (a parent that is not a sub-admin counts as "directly under the admin"). */
export async function loadTeam(): Promise<TeamMember[]> {
  await dbConnect();
  const rows = await AdminUser.find({ role: "subadmin" }).select("name email createdById isActive").sort({ createdAt: 1 }).lean();
  const ids = new Set(rows.map((r) => String(r._id)));
  return rows.map((r) => {
    const parent = r.createdById ? String(r.createdById) : null;
    return {
      id: String(r._id),
      name: r.name || r.email,
      email: r.email,
      parentId: parent && parent !== String(r._id) && ids.has(parent) ? parent : null,
      isActive: r.isActive !== false,
    };
  });
}

export async function getScope(admin: AdminClaims): Promise<AdminScope> {
  if (admin.role === "trader") return { all: false, selfId: String(admin.id), team: [] };
  const team = await loadTeam();
  if (admin.role !== "subadmin") return { all: true, selfId: null, team };
  const selfId = String(admin.id);
  const mine = descendantsOf(selfId, team);
  return { all: false, selfId, team: team.filter((m) => mine.has(m.id)) };
}

export const scopeIds = (s: AdminScope): Types.ObjectId[] => s.team.filter((m) => isValidObjectId(m.id)).map((m) => new Types.ObjectId(m.id));

/** Partner filter for a scope. An empty team matches nothing (never `null`, which would match every self-signup). */
export const partnerFilter = (s: AdminScope): Record<string, unknown> => (s.all ? {} : { createdByAdminId: { $in: scopeIds(s) } });

/** Filter for records owned by a sub-admin account (bots, sub-admin channels, messages). null owner = the admin. */
export const ownerFilter = (s: AdminScope, field = "ownerAdminId"): Record<string, unknown> => (s.all ? {} : { [field]: { $in: scopeIds(s) } });

export async function partnerScope(admin: AdminClaims): Promise<Record<string, unknown>> {
  return admin.role === "subadmin" || admin.role === "trader" ? partnerFilter(await getScope(admin)) : {};
}

/** Admin account id to stamp on partners this admin creates (ENV super-admin has none). */
export function creatorAdminId(admin: AdminClaims): Types.ObjectId | null {
  return admin.id && isValidObjectId(admin.id) ? new Types.ObjectId(admin.id) : null;
}

/** Owner of bots, messages, files and links this admin makes: the sub-admin or trader, or null for the admin side. */
export const ownerIdFor = (admin: AdminClaims): Types.ObjectId | null => (admin.role === "subadmin" || admin.role === "trader" ? creatorAdminId(admin) : null);

export async function canAccessPartner(admin: AdminClaims, partnerId: string): Promise<boolean> {
  if (admin.role === "trader") return false;
  if (admin.role !== "subadmin") return true;
  if (!isValidObjectId(partnerId) || !isValidObjectId(admin.id)) return false;
  const filter = partnerFilter(await getScope(admin));
  return Boolean(await Partner.exists({ $and: [{ _id: partnerId }, filter] }));
}

// ---------------------------------------------------------------- where a partner came from

export type UserSource = "subadmin" | "admin" | "self";

/** A partner's group: a sub-admin id, "admin" (the admin's own) or "self" (registered on the home page). */
export function ownerKeyOf(p: { createdByAdminId?: unknown; createdBy?: string | null }, teamIds: Set<string>): string {
  const id = p.createdByAdminId ? String(p.createdByAdminId) : "";
  if (id && teamIds.has(id)) return id;
  return p.createdBy === "self-signup" ? "self" : "admin";
}
export const sourceOf = (ownerKey: string): UserSource => (ownerKey === "self" || ownerKey === "admin" ? ownerKey : "subadmin");
