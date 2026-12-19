import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { partnerOr401 } from "@/lib/partner-auth";
import { handleSectionShuffleAction } from "@/lib/page-builder/section-api";
import { hit } from "@/lib/rate-limit";

/** Partner-scoped per-section shuffle / preview / apply / undo / reset / lock. */
export async function POST(req: Request): Promise<Response> {
  if (!PARTNER_PAGE_EDITING) return fail(404, "not found");
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const rl = await hit(`partner_sec_shuffle_${String(session._id)}`, 60, 3600);
  if (!rl.ok) return fail(429, "Too many section edits. Please try again shortly.");

  const raw = await readJson(req);
  const res = await handleSectionShuffleAction(session, raw);
  return json(res.body, res.status);
}
