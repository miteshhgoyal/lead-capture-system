/**
 * Telegram broadcast bot: settings. Same env names as the old bot.fcl.com service (bot.py),
 * read lazily so the site still builds and boots when the bot is not configured.
 *
 *   BOT_TOKEN        token from @BotFather (TELEGRAM_BOT_TOKEN is accepted as an alias)
 *   OWNER_ID         your numeric Telegram user id: only this account can use the owner menu
 *   GEMINI_API_KEY   Google AI Studio key used for the rewrites
 *   REWRITE_MODEL    Gemini model (default gemini-3.5-flash-lite)
 *   SEND_DELAY       seconds between groups in the owner menu (default 1.0)
 *   LINK_TIMEOUT     seconds a group added by a stranger may stay unlinked before the bot leaves (default 600)
 *   BOT_USERNAME     optional, the bot's @username (otherwise read from Telegram on start)
 *   BOT_POLLING      "false" turns the update loop off in this process (e.g. a dev machine sharing the prod token)
 */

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
export const linkTimeoutSec = (): number => Math.max(60, num(process.env.LINK_TIMEOUT, 600));
export const pollingEnabled = (): boolean => botConfigured() && (process.env.BOT_POLLING ?? "true").trim().toLowerCase() !== "false";

/** How many request_ids to remember for the idempotent send. */
export const MAX_SENT_KEEP = 5000;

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
