/**
 * Telegram bot settings. Same env names as the old bot.fcl.com service, read lazily so the site builds and
 * boots without them.
 *
 *   BOT_TOKEN          token from @BotFather (TELEGRAM_BOT_TOKEN accepted as an alias)
 *   OWNER_ID           your numeric Telegram user id: only this account gets the owner menu
 *   GEMINI_API_KEY     Google AI Studio key for the rewrites
 *   REWRITE_MODEL      Gemini model (default gemini-3.5-flash-lite)
 *   SEND_DELAY         seconds between groups in the owner menu (default 1.0)
 *   LINK_TIMEOUT       seconds a stranger-added group may stay unlinked before the bot leaves (default 600)
 *   BOT_MODE           webhook (default) | polling (local dev with a test bot) | off
 *   BOT_WEBHOOK_SECRET optional; derived from the token otherwise
 *   BOT_CRON_SECRET    optional bearer for /bot/cron; TELEGRAM_CRON_SECRET is used otherwise
 *   NEXT_PUBLIC_SITE_URL  the webhook is <site>/bot/webhook
 */
import { createHash } from "node:crypto";

const num = (v: string | undefined, def: number) => {
  const n = Number(v);
  return v !== undefined && v.trim() !== "" && Number.isFinite(n) ? n : def;
};

export const botToken = (): string => (process.env.BOT_TOKEN ?? process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
export const botConfigured = (): boolean => !!botToken();
/** 0 when not set: then nobody gets the owner menu. */
export const ownerId = (): number => num(process.env.OWNER_ID, 0);
export const geminiKey = (): string => (process.env.GEMINI_API_KEY ?? "").trim();
export const rewriteModel = (): string => (process.env.REWRITE_MODEL ?? "").trim() || "gemini-3.5-flash-lite";
export const sendDelayMs = (): number => Math.max(0, num(process.env.SEND_DELAY, 1.0)) * 1000;
export const linkTimeoutMs = (): number => Math.max(60, num(process.env.LINK_TIMEOUT, 600)) * 1000;

export type BotMode = "webhook" | "polling" | "off";
export function botMode(): BotMode {
  const m = (process.env.BOT_MODE ?? "").trim().toLowerCase();
  return m === "polling" || m === "off" ? m : "webhook";
}

export const siteUrl = (): string => (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
export const webhookUrl = (): string => `${siteUrl()}/bot/webhook`;

/** Telegram echoes this in X-Telegram-Bot-Api-Secret-Token on every webhook call. */
export function webhookSecret(): string {
  const explicit = (process.env.BOT_WEBHOOK_SECRET ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 256);
  if (explicit) return explicit;
  const token = botToken();
  return token ? createHash("sha256").update(`fcl-bot-webhook:${token}`).digest("hex").slice(0, 48) : "";
}

export const cronSecret = (): string => (process.env.BOT_CRON_SECRET ?? process.env.TELEGRAM_CRON_SECRET ?? "").trim();

/** Remembered send request_ids (idempotency), and processed update ids (Telegram retries). */
export const SEND_KEEP_DAYS = 30;
export const SEND_STALE_MS = 2 * 60 * 1000;

export const DEFAULT_STYLES = [
  "Hinglish (Hindi written in English letters mixed with English), casual and friendly",
  "Gen Z slang, short and punchy, light emojis, lowercase vibe",
  "Casual desi Hinglish, like talking to a close friend",
  "Simple clean English, friendly and energetic",
  "Gen Z Hinglish mix, memes-y but still clear",
  "Slightly formal but warm English",
];

export const SYSTEM_PROMPT =
  "You rewrite short chat messages for community groups. " +
  "You get one original message and a numbered list of styles. " +
  "Write one rewrite of the message per style, in the same order.\n" +
  "Rules:\n" +
  "- Keep the exact meaning. Do not add, remove or change facts.\n" +
  "- Keep all numbers, prices, tickers/symbols, times, links, @mentions and hashtags EXACTLY as written.\n" +
  "- Do not add advice, promises, guarantees, or any claim that was not in the original.\n" +
  "- Keep it about the same length as the original.\n" +
  "- Each rewrite must be clearly different in wording from the others.\n" +
  "- Output ONLY a JSON array of strings. No explanations.";
