import { adminOr401 } from "@/lib/admin-auth";
import { buildAdminSubtree, buildAdminTree } from "@/lib/admin-tree";
import { fail, json } from "@/lib/http";

/** Sub-admin: their own tree. Full admin: every creator's tree. */
export async function GET(): Promise<Response> {
  const admin = await adminOr401();
  if (admin instanceof Response) return admin;
  try {
    const tree = admin.role === "subadmin" ? await buildAdminSubtree(String(admin.id)) : await buildAdminTree();
    return json({ ok: true, viewer: { role: admin.role, name: admin.name ?? admin.email, email: admin.email }, tree });
  } catch (e) {
    console.error("[api/admin/team]", e);
    return fail(500, "Could not load team data");
  }
}
