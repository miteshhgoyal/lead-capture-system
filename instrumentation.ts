export async function register(): Promise<void> {
  // Telegram bot (bot/): in production, point Telegram's webhook at <site>/bot/webhook; in dev, optional polling.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startBot } = await import("./bot/lifecycle");
  startBot();
  // Scheduled messages and channel snapshots. Production only: a dev server must never send real messages by itself.
  if (process.env.NODE_ENV === "production") {
    const { startScheduler } = await import("./lib/telegram/scheduler");
    startScheduler();
  }
}
