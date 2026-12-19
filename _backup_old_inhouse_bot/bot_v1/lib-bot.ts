/**
 * The CRM's handle on the Telegram broadcast bot. Server-only.
 *
 * The bot used to be a separate service (bot.fcl.com, bot.py) reached over HTTP with BOT_API_URL/BOT_API_KEY.
 * It now runs inside this app (bot/), so these functions call it directly. Names, answers and error codes are
 * unchanged (`unknown_group`, `rate_limited`, `rewrite_failed`, ...), so the rest of the CRM did not change.
 */
import { apiGroup, apiLeave, apiRewrite, apiSend, type ApiResult } from "@/bot/api";
import { rt } from "@/bot/store";

export class BotError extends Error {
  /** HTTP-style status from the bot, or 0 when the bot is not configured / Telegram could not be reached. */
  readonly status: number;
  /** Error code (`unknown_group`, `rate_limited`, ...). */
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = "BotError";
    this.status = status;
    this.code = code;
  }

  /** Worth retrying with the same request: the bot may still succeed. */
  get transient(): boolean {
    return this.status === 0 || this.status === 409 || this.status === 429 || this.status >= 500;
  }
}

function unwrap<T>(r: ApiResult): T {
  if (r.status !== 200 || r.body.ok !== true) {
    const code = typeof r.body.error === "string" ? r.body.error : `bot_${r.status}`;
    // not configured: status 0 like "bot unreachable" before, so callers treat it the same way
    throw new BotError(code === "bot_not_configured" ? 0 : r.status, code);
  }
  return r.body as T;
}

export const rewrite = async (text: string, style: string) => unwrap<{ text: string; unchanged?: boolean }>(await apiRewrite(text, style));

/** Idempotent on `requestId`: retrying the same id never posts twice. */
export const sendToGroup = async (chatId: string, text: string, requestId: string) =>
  unwrap<{ message_id: number }>(await apiSend(chatId, text, requestId));

export const groupInfo = async (chatId: string) =>
  unwrap<{ title: string; members: number; status: string; can_post: boolean }>(await apiGroup(chatId));

export const leaveGroup = async (chatId: string) => unwrap<{ ok: true }>(await apiLeave(chatId));

/** The username Telegram reported for BOT_TOKEN when the bot started (so links always match the token), else BOT_USERNAME. */
export function botUsername(): string {
  const username = rt().me?.username || (process.env.BOT_USERNAME ?? "").trim().replace(/^@/, "") || "";
  if (!username) throw new BotError(0, "bot_not_configured");
  return username;
}

/**
 * Deep link that opens Telegram's "add bot as channel admin" screen with posting rights.
 * Telegram passes no payload for channels; the site connects the channel by checking Telegram itself
 * (lib/telegram/detect.ts).
 */
export function channelAddLink(): string {
  return `https://t.me/${botUsername()}?startchannel&admin=post_messages+edit_messages+delete_messages`;
}

/** Text the partner posts in their channel once the bot is an admin there. */
export const connectCommand = (token: string) => `/connect ${token}`;

/** Group link: Telegram sends "/start TOKEN" in the picked group, and the bot links it (bot/handlers.ts linkGroup). */
export function connectLink(token: string): string {
  return `https://t.me/${botUsername()}?startgroup=${token}&admin=post_messages`;
}
