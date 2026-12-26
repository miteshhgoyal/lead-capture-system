import { json } from "@/lib/http";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { brokerReach } from "@/lib/telegram/deliveries";

/** What a broker promo would do: which links the channels get, plus a sample for the preview. */
export async function GET(req: Request): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  const scope = new URL(req.url).searchParams.get("scope") === "primary" ? "primary" : "all";
  return json({ ok: true, ...(await brokerReach(scope)) });
}
