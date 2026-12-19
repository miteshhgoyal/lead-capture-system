import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { requireFullAdmin, hashPasswordAsync, invalidateAdminUser } from "@/lib/admin-auth";
import { invalidateAdminTree } from "@/lib/admin-tree";
import { dbConnect } from "@/lib/db";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { AdminUser } from "@/lib/models/AdminUser";
import { Partner } from "@/lib/models/Partner";

const PatchBody = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200).optional(),
  phone: z.string().trim().max(30).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(200).optional().or(z.literal("")),
});

function authError(e: unknown): Response | null {
  const status = (e as { status?: number })?.status;
  return status === 401 || status === 403 ? fail(status, status === 401 ? "unauthorized" : "forbidden") : null;
}

export async function PATCH(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  try {
    await requireFullAdmin();
    const { id } = await props.params;
    if (!isValidObjectId(id)) return fail(400, "Invalid ID");
    const parsed = PatchBody.safeParse(await readJson(req));
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
    const body = parsed.data;

    await dbConnect();
    const user = await AdminUser.findById(id);
    if (!user) return fail(404, "User not found");
    // Only sub-admin accounts are managed here (there is exactly one admin).
    if (user.role !== "subadmin") return fail(403, "Only sub-admin accounts can be changed here.");

    if (body.email && body.email !== user.email) {
      if (body.email === (process.env.ADMIN_EMAIL || "").trim().toLowerCase()) return fail(409, "That email belongs to the admin.");
      if (await AdminUser.exists({ email: body.email, _id: { $ne: user._id } })) return fail(409, "Another account uses this email.");
      user.email = body.email;
    }
    if (body.name !== undefined) user.name = body.name;
    if (body.phone !== undefined) user.phone = body.phone;
    if (body.isActive !== undefined) user.isActive = body.isActive;
    if (body.password) user.passwordHash = await hashPasswordAsync(body.password);
    await user.save();

    await Promise.all([invalidateAdminUser(id), invalidateAdminTree()]);
    return json({ ok: true });
  } catch (e) {
    const r = authError(e);
    if (r) return r;
    console.error("[api/admin/users PATCH]", e);
    return fail(500, "Could not update the user");
  }
}

/** Deletes a sub-admin account. Refused while the sub-admin has at least one partner. */
export async function DELETE(req: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  try {
    const admin = await requireFullAdmin();
    const { id } = await props.params;
    if (!isValidObjectId(id)) return fail(400, "Invalid ID");
    if (String(admin.id) === id) return fail(400, "You can't delete your own account.");

    await dbConnect();
    const user = await AdminUser.findById(id).select("role").lean();
    if (!user) return fail(404, "User not found");
    if (user.role !== "subadmin") return fail(403, "Only sub-admin accounts can be deleted.");

    // Never delete a sub-admin who still has partners (active or not): their tree must stay intact.
    const owned = await Partner.countDocuments({ createdByAdminId: user._id });
    if (owned > 0) {
      return fail(409, `This sub-admin has ${owned} partner${owned === 1 ? "" : "s"}. A sub-admin with partners can't be deleted. Deactivate them instead.`);
    }

    await AdminUser.deleteOne({ _id: id });
    await Promise.all([invalidateAdminUser(id), invalidateAdminTree()]);
    return json({ ok: true });
  } catch (e) {
    const r = authError(e);
    if (r) return r;
    console.error("[api/admin/users DELETE]", e);
    return fail(500, "Could not delete the user");
  }
}
