import { timingSafeEqual } from "node:crypto";
import { fail, json } from "@/lib/http";
import { checkPendingInvites } from "@/lib/ib-onboarding";
import { expireStale, resumeStuckGeneration } from "@/lib/telegram/deliveries";
import { runDueMessages } from "@/lib/telegram/messages";
import { syncDueStats } from "@/lib/telegram/stats-sync";
import { detectOpenSessions, verifySiteChannels } from "@/lib/telegram/detect";

export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

/**
 * Scheduler entry point (every 5-15 minutes is plenty):
 *   - sends scheduled Telegram messages that are due and takes channel snapshots
 *   - expires pending previews older than 24h
 *   - finishes preview generation that a killed after() worker left behind
 */
async function run(req: Request): Promise<Response> {
  if (!authorized(req)) return fail(401, "unauthorized");
  const expired = await expireStale();
  const [connected, dropped] = await Promise.all([
    detectOpenSessions().catch(() => 0),
    verifySiteChannels().catch(() => 0),
  ]);
  // Due messages first, then statistics; both continue on the next call when time runs out.
  const messages = await runDueMessages({ budgetMs: 15_000 }).catch(() => 0);
  const stats = await syncDueStats(20_000).catch(() => null);
  const resumed = await resumeStuckGeneration({ max: 3, budgetMs: 10_000 });
  const invites = await checkPendingInvites(3).catch(() => 0);
  return json({ ok: true, messages, stats, expired, resumed, connected, dropped, invites });
}

export const GET = run;
export const POST = run;
