import { cachedRead } from "@/lib/api-cache";
import { json } from "@/lib/http";
import { broadcasterOr401 } from "@/lib/admin-auth";
import { parseRange } from "@/lib/app-time";
import { telegramAnalytics } from "@/lib/telegram/analytics";

/** ?range=today|7d|30d|month|custom&from=&to= → audience and views over the broadcast channels. */
export async function GET(req: Request): Promise<Response> {
  const admin = await broadcasterOr401();
  if (admin instanceof Response) return admin;
  const { range } = parseRange(new URL(req.url).searchParams);
  return json(await cachedRead(req, admin, async () => ({ ok: true, ...(await telegramAnalytics(range)) }), 60));
}
