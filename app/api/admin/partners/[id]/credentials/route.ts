import { canAccessPartner } from "@/lib/admin-scope";
import { isValidObjectId } from "mongoose";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { adminOr401, hashPasswordAsync } from "@/lib/admin-auth";
import { invalidatePartnerCache } from "@/lib/partner-auth";
import { AdminCredentialsSchema } from "@/lib/validation/partner-portal";

/** Admin sets or resets a partner's portal login ID / password. Resetting the password signs the partner out everywhere. */
export async function POST(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const admin = await adminOr401();
  if (admin instanceof Response) return admin;

  const { id } = await props.params;
  if (!isValidObjectId(id)) return fail(400, "Invalid ID");
  if (!(await canAccessPartner(admin, id))) return fail(404, "Partner not found");

  const parsed = AdminCredentialsSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
  const { loginId, password } = parsed.data;

  try {
    await dbConnect();
    const partner = await Partner.findById(id).select("+passwordHash slug loginId").lean();
    if (!partner) return fail(404, "Partner not found");

    if (loginId !== partner.loginId && (await Partner.exists({ loginId, _id: { $ne: id } }))) {
      return fail(409, "That login ID is already in use.");
    }
    if (!password && !partner.passwordHash) return fail(400, "Set a password for the first login.");

    // Targeted update: saving the whole document would re-validate unrelated (possibly legacy) fields
    // and fail the reset for partners with an old/incomplete profile.
    const set: Record<string, unknown> = { loginId };
    // A password the admin chose replaces the default one, so there is nothing left to force.
    if (password) Object.assign(set, { passwordHash: await hashPasswordAsync(password), mustChangePassword: false });
    await Partner.updateOne({ _id: id }, { $set: set }, { runValidators: false });
    await invalidatePartnerCache(id, partner.slug);
    return json({ ok: true, loginId, passwordChanged: Boolean(password) });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return fail(409, "That login ID is already in use.");
    console.error("[admin/partners/credentials]", e);
    return fail(500, "Could not save the login. Please try again.");
  }
}
