import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { hit, clientIp } from "@/lib/rate-limit";
import { signupPartner } from "@/lib/partner-signup";

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");

  const rl = await hit(`partner_signup_${clientIp(req)}`, 5, 3600); // 5 sign-ups / hour / IP
  if (!rl.ok) return fail(429, "Too many sign-ups from this network. Try again later.");

  const result = await signupPartner(await readJson(req));
  return result.ok ? json({ ok: true, slug: result.slug }) : fail(result.status, result.error);
}
