import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { partnerOr401 } from "@/lib/partner-auth";
import { hit } from "@/lib/rate-limit";
import { makeOwnerAdmin } from "@/lib/signup-channel";
import { explain } from "@/lib/telegram/channel-gateway";

const Body = z.object({ check: z.boolean().default(false), userId: z.string().regex(/^\d{1,20}$/).optional() });

/** The partner's admin invite for the channel we made; `check` makes them admin once they have joined. */
export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");
  const partner = await partnerOr401();
  if (partner instanceof Response) return partner;
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, "Invalid request");
  if (!(await hit(`channel_admin_${String(partner._id)}`, 20, 3600)).ok) return fail(429, "Too many tries. Try again in an hour.");

  try {
    const result = await makeOwnerAdmin(partner, parsed.data.check, parsed.data.userId);
    return result ? json({ ok: true, ...result }) : fail(404, "There is no channel waiting for you.");
  } catch (e) {
    console.error("[partner/channel-admin]", explain(e), e instanceof Error ? e.message : "");
    return fail(502, "We could not reach your channel right now. Try again in a little while.");
  }
}
