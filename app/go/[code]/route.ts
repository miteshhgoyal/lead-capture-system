import { dayOf } from "@/lib/app-time";
import { clientIp } from "@/lib/rate-limit";
import { followLink, isCode } from "@/lib/tracking";

export const dynamic = "force-dynamic";

/** Tracking links: count the visit, then send the visitor on. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }): Promise<Response> {
  const code = (await ctx.params).code.toLowerCase();
  let target: string | null = null;
  if (isCode(code)) {
    try {
      target = await followLink(code, { ip: clientIp(req), ua: req.headers.get("user-agent"), day: dayOf(Date.now()) });
    } catch (e) {
      console.error("[go]", e instanceof Error ? e.message : e);
    }
  }
  return new Response(null, {
    status: 302,
    headers: { Location: target || "/", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "origin" },
  });
}
