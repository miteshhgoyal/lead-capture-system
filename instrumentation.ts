export async function register(): Promise<void> {
  // Telegram bot (bot/): in production, point Telegram's webhook at <site>/bot/webhook; in dev, optional polling.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startBot } = await import("./bot/lifecycle");
  startBot();
}
