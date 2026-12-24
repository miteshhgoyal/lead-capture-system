/**
 * Telegram bot settings. Read lazily so the site builds and boots without them.
 *
 *   BOT_TOKEN             token from @BotFather
 *   OWNER_ID              numeric Telegram user id: only this account gets the owner menu
 *   GEMINI_API_KEY        Google AI Studio key for the rewrites
 *   CRON_SECRET           Bearer secret for /bot/cron and /api/telegram/cron
 *   NEXT_PUBLIC_SITE_URL  the webhook is <site>/bot/webhook
 */
import { createHash } from "node:crypto";

const num = (v: string | undefined, def: number) => {
  const n = Number(v);
  return v !== undefined && v.trim() !== "" && Number.isFinite(n) ? n : def;
};

export const botToken = (): string => (process.env.BOT_TOKEN ?? "").trim();
export const botConfigured = (): boolean => !!botToken();
/** 0 when not set: then nobody gets the owner menu. */
export const ownerId = (): number => num(process.env.OWNER_ID, 0);
export const geminiKey = (): string => (process.env.GEMINI_API_KEY ?? "").trim();
export const rewriteModel = (): string => "gemini-3.5-flash-lite";
export const sendDelayMs = (): number => 1000;
export const linkTimeoutMs = (): number => 600_000;

export type BotMode = "webhook";
export function botMode(): BotMode {
  return "webhook";
}

export const siteUrl = (): string => (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
export const webhookUrl = (): string => `${siteUrl()}/bot/webhook`;

/** Telegram echoes this in X-Telegram-Bot-Api-Secret-Token on every webhook call. */
export function webhookSecret(): string {
  const token = botToken();
  return token ? createHash("sha256").update(`fcl-bot-webhook:${token}`).digest("hex").slice(0, 48) : "";
}

export const cronSecret = (): string => (process.env.CRON_SECRET ?? "").trim();

/** Remembered send request_ids (idempotency), and processed update ids (Telegram retries). */
export const SEND_KEEP_DAYS = 30;
/** Longer than the slowest upload of a video (3 minutes), so a send in progress is never repeated. */
export const SEND_STALE_MS = 4 * 60 * 1000;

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
