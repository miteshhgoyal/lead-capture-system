import { fail, json, readJson } from "@/lib/http";
import { requireIbIntegrationAuth } from "@/lib/ib-auth";
import { getIbPartner, updateIbPartner } from "@/lib/ib-partners";

type Props = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Props) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const { id } = await params;
  const partner = await getIbPartner(id);
  if (!partner) return fail(404, "Partner not found");
  return json({ ok: true, partner });
}

export async function PATCH(req: Request, { params }: Props) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const { id } = await params;
  const body = await readJson(req);
  if (!body) return fail(400, "Invalid JSON body");

  try {
    const res = await updateIbPartner(id, body);
    if (!res.ok) return fail(res.status, res.error);
    return json({ ok: true, partner: res.partner });
  } catch (err) {
    console.error("[integrations/ib/partners PATCH]", err instanceof Error ? err.message : "error");
    return fail(500, "Failed to update partner");
  }
}
