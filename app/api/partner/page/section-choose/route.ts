import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { partnerOr401 } from "@/lib/partner-auth";
import { handleSectionChooseAction } from "@/lib/page-builder/section-api";
import { hit } from "@/lib/rate-limit";

/** Partner-scoped section variant chooser or curated style switch (supports preview + apply). */
export async function POST(req: Request): Promise<Response> {
  if (!PARTNER_PAGE_EDITING) return fail(404, "not found");
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const rl = await hit(`partner_sec_choose_${String(session._id)}`, 60, 3600);
  if (!rl.ok) return fail(429, "Too many section edits. Please try again shortly.");

  const raw = await readJson(req);
  const res = await handleSectionChooseAction(session, raw);
  return json(res.body, res.status);
}
