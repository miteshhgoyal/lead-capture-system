import { fail, json, readJson } from "@/lib/http";
import { requireIbIntegrationAuth } from "@/lib/ib-auth";
import { createOrGetIbPartner } from "@/lib/ib-partners";

export async function POST(req: Request) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) return fail(400, "Invalid JSON body");

  try {
    const res = await createOrGetIbPartner(body);
    if (!res.ok) return fail(res.status, res.error);
    return json(
      {
        ok: true,
        created: res.created,
        partner: res.partner,
        credentials: res.credentials,
      },
      res.status
    );
  } catch (err) {
    console.error("[integrations/ib/partners POST]", err instanceof Error ? err.message : "error");
    return fail(500, "Failed to create partner");
  }
}
