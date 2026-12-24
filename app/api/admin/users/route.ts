import { z } from "zod";
import { requireFullAdmin, hashPasswordAsync } from "@/lib/admin-auth";
import { creatorAdminId } from "@/lib/admin-scope";
import { buildAdminTree, invalidateAdminTree } from "@/lib/admin-tree";
import { dbConnect } from "@/lib/db";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { AdminUser } from "@/lib/models/AdminUser";

const CreateBody = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  phone: z.string().trim().max(30).optional().default(""),
  role: z.enum(["subadmin", "trader"]).default("subadmin"),
  /** Sub-admin this account reports to; empty = directly under the admin. */
  parentId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
});

function authError(e: unknown): Response | null {
  const status = (e as { status?: number })?.status;
  return status === 401 || status === 403 ? fail(status, status === 401 ? "unauthorized" : "forbidden") : null;
}

/** Sub-admin accounts with their partner trees, and the traders (admin only). */
export async function GET(): Promise<Response> {
  try {
    const admin = await requireFullAdmin();
    const tree = await buildAdminTree();
    const traders = await AdminUser.find({ role: "trader" }).select("name email phone isActive lastLoginAt").sort({ createdAt: 1 }).lean();
    return json({ ok: true, viewer: { id: admin.id, role: admin.role, email: admin.email }, tree,
      traders: traders.map((t) => ({ adminId: String(t._id), name: t.name || t.email, email: t.email, phone: t.phone ?? "", isActive: t.isActive !== false, lastLoginAt: t.lastLoginAt?.toISOString() ?? null })),
    });
  } catch (e) {
    const r = authError(e);
    if (r) return r;
    console.error("[api/admin/users GET]", e);
    return fail(500, "Could not load users");
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  try {
    const admin = await requireFullAdmin();
    const parsed = CreateBody.safeParse(await readJson(req));
    if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Invalid details");
    // One admin only: every account created here is a sub-admin or a trader.
    const { name, email, password, phone, role } = parsed.data;
    const parentId = role === "subadmin" ? parsed.data.parentId : null;

    if (email === (process.env.ADMIN_EMAIL || "").trim().toLowerCase()) return fail(409, "That email belongs to the admin.");
    await dbConnect();
    if (await AdminUser.exists({ email })) return fail(409, "An account with this email already exists.");
    if (parentId && !(await AdminUser.exists({ _id: parentId, role: "subadmin" }))) return fail(400, "That parent sub-admin does not exist.");
    const user = await AdminUser.create({
      name,
      email,
      phone,
      role,
      isActive: true,
      passwordHash: await hashPasswordAsync(password),
      createdById: parentId ?? creatorAdminId(admin),
    });
    await invalidateAdminTree();
    return json({ ok: true, user: { _id: String(user._id), name, email, role } });
  } catch (e) {
    const r = authError(e);
    if (r) return r;
    if ((e as { code?: number }).code === 11000) return fail(409, "An account with this email already exists.");
    console.error("[api/admin/users POST]", e);
    return fail(500, "Could not create the user");
  }
}
