/**
 * Starting the bot and keeping Telegram pointed at it.
 *
 *   webhook (default)  Telegram POSTs every update to <NEXT_PUBLIC_SITE_URL>/bot/webhook. In production the site
 *                      registers that URL itself on start (and /bot/cron re-checks it). No background loop needed.
 *   polling            local development only, with a separate test bot token: the site asks Telegram for updates.
 *   off                the site never talks to Telegram for updates (CRM sends still work).
 */
import { botConfigured, botMode, webhookSecret, webhookUrl } from "./config";
import { sweep } from "./chats";
import { processUpdate } from "./dispatch";
import { repo } from "./repo";
import * as tg from "./telegram";
import { RetryAfter, TelegramError } from "./telegram";

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const state = ((globalThis as unknown as { __fclBotLife?: { started: boolean; lastSweep: number } }).__fclBotLife ??= {
  started: false,
  lastSweep: 0,
});

/** Points Telegram at /bot/webhook (always when `force`, otherwise only if it points elsewhere). */
export async function ensureWebhook(force = false): Promise<{ ok: boolean; url: string; changed: boolean; error?: string }> {
  const url = webhookUrl();
  if (!botConfigured()) return { ok: false, url, changed: false, error: "BOT_TOKEN is not set" };
  if (botMode() !== "webhook") return { ok: false, url, changed: false, error: `BOT_MODE is ${botMode()}` };
  if (!/^https:\/\/[^/]+\/bot\/webhook$/.test(url)) return { ok: false, url, changed: false, error: "NEXT_PUBLIC_SITE_URL must be the public https address of the site" };
  try {
    const info = await tg.getWebhookInfo();
    if (!force && info.url === url) return { ok: true, url, changed: false };
    await tg.setWebhook(url, webhookSecret());
    console.info(`[bot] webhook set to ${url}`);
    return { ok: true, url, changed: true };
  } catch (e) {
    return { ok: false, url, changed: false, error: errText(e) };
  }
}

/** Runs the sweeper at most once a minute per process (called on webhook traffic, cron and a timer). */
export async function maybeSweep(): Promise<number> {
  if (Date.now() - state.lastSweep < 60_000) return 0;
  state.lastSweep = Date.now();
  return sweep().catch((e) => {
    console.error("[bot] sweeper error:", errText(e));
    return 0;
  });
}

export interface BotStatus {
  configured: boolean;
  mode: string;
  username: string | null;
  ownerSet: boolean;
  geminiSet: boolean;
  webhook: { expected: string; current: string | null; ok: boolean; pending: number; lastError: string | null } | null;
  ownerGroups: number;
  pendingGroups: number;
  error?: string;
}

export async function botStatus(): Promise<BotStatus> {
  const s: BotStatus = {
    configured: botConfigured(),
    mode: botMode(),
    username: null,
    ownerSet: !!Number(process.env.OWNER_ID),
    geminiSet: !!process.env.GEMINI_API_KEY?.trim(),
    webhook: null,
    ownerGroups: 0,
    pendingGroups: 0,
  };
  try {
    const [owners, pending] = await Promise.all([repo().chats.list("owner"), repo().chats.list("pending")]);
    s.ownerGroups = owners.length;
    s.pendingGroups = pending.length;
    if (!s.configured) return s;
    s.username = (await tg.getMe()).username;
    const info = await tg.getWebhookInfo();
    s.webhook = {
      expected: webhookUrl(),
      current: info.url || null,
      ok: info.url === webhookUrl(),
      pending: info.pending_update_count,
      lastError: info.last_error_message
        ? `${info.last_error_message}${info.last_error_date ? ` (${new Date(info.last_error_date * 1000).toISOString()})` : ""}`
        : null,
    };
  } catch (e) {
    s.error = errText(e);
  }
  return s;
}

async function pollLoop(): Promise<void> {
  let offset = 0;
  let backoff = 1000;
  for (;;) {
    try {
      await tg.deleteWebhook();
      console.info(`[bot] @${(await tg.getMe()).username} is running (polling, dev)`);
      break;
    } catch (e) {
      console.warn("[bot] start failed, retrying:", errText(e));
      await sleep(backoff);
      backoff = Math.min(backoff * 2, 60_000);
    }
  }
  for (;;) {
    try {
      const updates = await tg.getUpdates(offset, 50);
      backoff = 1000;
      for (const u of updates) {
        offset = Math.max(offset, u.update_id + 1);
        await processUpdate(u);
      }
    } catch (e) {
      if (e instanceof RetryAfter) await sleep((e.retryAfter + 1) * 1000);
      else {
        if (e instanceof TelegramError && e.code === 409) console.warn("[bot] Telegram says another poller or a webhook is active (409).");
        else console.warn("[bot] getUpdates failed:", errText(e));
        await sleep(backoff);
        backoff = Math.min(backoff * 2, 30_000);
      }
    }
  }
}

/** Called once per server process from instrumentation.ts. */
export function startBot(): void {
  if (state.started) return;
  state.started = true;
  if (!botConfigured()) return void console.info("[bot] BOT_TOKEN is not set: Telegram bot is off");
  const mode = botMode();
  if (mode === "off") return void console.info("[bot] BOT_MODE=off");

  const timer = setInterval(() => void maybeSweep(), 60_000);
  timer.unref?.();

  if (mode === "polling") {
    void pollLoop();
    return;
  }
  if (process.env.NODE_ENV !== "production") {
    console.info("[bot] webhook mode: Telegram can only reach the live site. For local testing use a test bot with BOT_MODE=polling.");
    return;
  }
  void (async () => {
    for (let i = 0; i < 5; i++) {
      const r = await ensureWebhook(true);
      if (r.ok) return void console.info(`[bot] @${(await tg.getMe().catch(() => ({ username: "?" }))).username} is running (webhook ${r.url})`);
      console.warn("[bot] could not set the webhook:", r.error);
      if (r.error?.startsWith("NEXT_PUBLIC_SITE_URL") || r.error?.startsWith("BOT_")) return;
      await sleep(5000 * (i + 1));
    }
  })();
}
