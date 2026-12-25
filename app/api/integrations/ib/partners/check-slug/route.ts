import { fail, json, readJson } from "@/lib/http";
import { requireIbIntegrationAuth } from "@/lib/ib-auth";
import { checkSlugAvailability } from "@/lib/ib-partners";

export async function POST(req: Request) {
  const denied = requireIbIntegrationAuth(req);
  if (denied) return denied;

  const body = (await readJson(req)) as { slug?: string; name?: string; email?: string } | null;
  if (!body) return fail(400, "Invalid JSON body");

  try {
    const res = await checkSlugAvailability(body);
    return json({ ok: true, ...res });
  } catch (err) {
    console.error("[integrations/ib/partners/check-slug POST]", err instanceof Error ? err.message : "error");
    return fail(500, "Slug check failed");
  }
}
