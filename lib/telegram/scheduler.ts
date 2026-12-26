/** Background work of the production server: due messages every 20 s, channel snapshots every 10 min. */
import { checkPendingInvites } from "@/lib/ib-onboarding";
import { migrateChannelBots } from "./bots";
import { runDueMessages } from "./messages";
import { syncDueStats } from "./stats-sync";

const g = globalThis as unknown as { __fclScheduler?: boolean };

function every(ms: number, name: string, job: () => Promise<unknown>): void {
  let busy = false;
  const t = setInterval(() => {
    if (busy) return;
    busy = true;
    job()
      .catch((e) => console.error(`[scheduler] ${name}:`, e instanceof Error ? e.message : e))
      .finally(() => (busy = false));
  }, ms);
  t.unref?.();
}

export function startScheduler(): void {
  if (g.__fclScheduler) return;
  g.__fclScheduler = true;
  void migrateChannelBots().catch((e) => console.error("[scheduler] channel bots:", e instanceof Error ? e.message : e));
  every(20_000, "messages", () => runDueMessages({ budgetMs: 10 * 60_000 }));
  every(10 * 60_000, "stats", () => syncDueStats(8 * 60_000));
  // IB leads who have joined their new channel become its admin.
  every(5 * 60_000, "ib-invites", () => checkPendingInvites());
}
