import { isValidObjectId, Types } from "mongoose";
import { dbConnect } from "./db";
import { Partner } from "./models/Partner";
import type { AdminClaims } from "./admin-token";

/** Mongo filter for the partners this admin may see: everything for full admins, own partners for sub-admins. */
export function partnerScope(admin: AdminClaims): Record<string, unknown> {
  if (admin.role !== "subadmin") return {};
  // An invalid id must match nothing (never `null`, which would match every self-signup).
  return isValidObjectId(admin.id) ? { createdByAdminId: new Types.ObjectId(admin.id) } : { _id: { $in: [] } };
}

/** Admin account id to stamp on partners this admin creates (ENV super-admin has none). */
export function creatorAdminId(admin: AdminClaims): Types.ObjectId | null {
  return admin.id && isValidObjectId(admin.id) ? new Types.ObjectId(admin.id) : null;
}

export async function canAccessPartner(admin: AdminClaims, partnerId: string): Promise<boolean> {
  if (admin.role !== "subadmin") return true;
  if (!isValidObjectId(partnerId) || !isValidObjectId(admin.id)) return false;
  await dbConnect();
  return Boolean(await Partner.exists({ _id: partnerId, createdByAdminId: admin.id }));
}
