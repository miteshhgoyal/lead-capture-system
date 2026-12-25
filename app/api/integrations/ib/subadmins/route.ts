import { fail, json } from "@/lib/http";
import { requireIbIntegrationAuth } from "@/lib/ib-auth";
import { listIbSubadmins } from "@/lib/ib-partners";

export async function GET(req: Request) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  try {
    return json({ ok: true, subadmins: await listIbSubadmins() });
  } catch (err) {
    console.error("[integrations/ib/subadmins GET]", err instanceof Error ? err.message : "error");
    return fail(500, "Failed to list sub-admins");
  }
}
