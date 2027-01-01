import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { revalidatePath } from "next/cache";
import { fail, json, sameOrigin } from "@/lib/http";
import { partnerOr401 } from "@/lib/partner-auth";
import { parseSeed } from "@/lib/page-builder/draft";
import { regeneratePartnerPage } from "@/lib/page-builder/persist";
import { hit } from "@/lib/rate-limit";

/** Partner re-rolls their own page: new layout variants, copy, theme and section order. */
export async function POST(req: Request): Promise<Response> {
  if (!PARTNER_PAGE_EDITING) return fail(404, "not found");
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const session = await partnerOr401();
  if (session instanceof Response) return session;

  const rl = await hit(`partner_shuffle_${String(session._id)}`, 100, 3600);
  if (!rl.ok) return fail(429, "Too many shuffles. Try again later.");

  const body = (await req.json().catch(() => ({}))) as { seed?: unknown; archetype?: "webinar" | "dev-tool" | "consumer-app" | "portfolio" | "local-service" | "editorial-luxury" };
  const seed = parseSeed(body?.seed);
  const config = await regeneratePartnerPage(session._id, {
    pro: true,
    // The seed of the preview on screen, so what was seen is what is published.
    ...(seed === undefined ? {} : { seed }),
    ...(body?.archetype ? { archetype: body.archetype } : {}),
  });
  if (!config) return fail(404, "Partner not found");
  try {
    revalidatePath(`/${session.slug}`);
  } catch {
    /* ignore */
  }
  return json({
    ok: true,
    seed: config.seed,
    layoutConfig: config.layoutConfig,
    themeConfig: config.themeConfig,
    sectionOrder: config.sectionOrder,
  });
}
