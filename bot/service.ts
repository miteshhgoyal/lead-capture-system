/**
 * What the CRM uses (partner portal, broadcasts, deliveries, channel checks). Server-only.
 * Error codes are the ones the CRM already handles: unknown_group, rate_limited, rewrite_failed,
 * bot_removed_or_blocked, telegram_error, in_progress, request_id_reused, bot_not_configured.
 */
import { DEFAULT_STYLES, SEND_STALE_MS, botConfigured } from "./config";
import { migrateChat } from "./chats";
import { crm } from "./crm";
import { repo } from "./repo";
import { buildVariants, withRewriteSlot } from "./rewrite";
import * as tg from "./telegram";
import { BadRequest, ChatMigrated, Forbidden, NetworkError, RetryAfter, TelegramError } from "./telegram";

export class BotError extends Error {
  /** HTTP-style status, or 0 when the bot is not configured / Telegram could not be reached. */
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.name = "BotError";
    this.status = status;
    this.code = code;
  }

  /** Worth retrying with the same request. */
  get transient(): boolean {
    return this.status === 0 || this.status === 409 || this.status === 429 || this.status >= 500;
  }
}

function ensureConfigured(): void {
  if (!botConfigured()) throw new BotError(0, "bot_not_configured");
}

/** Rewrites a message in one style (partner preview and broadcast deliveries). `note` adds a one-off instruction. */
export async function rewrite(text: string, style: string, note?: string): Promise<{ text: string; unchanged: boolean }> {
  if (typeof text !== "string" || !text.trim() || text.length > 4000) throw new BotError(400, "bad_text");
  const t = text.trim();
  const s = style?.trim() ? style.trim().slice(0, 300) : DEFAULT_STYLES[0];
  const r = await withRewriteSlot(() => buildVariants(t, [note ? `${s}. ${note}` : s], [{ chatId: "x" }]));
  if (r.failed) throw new BotError(502, "rewrite_failed");
  return { text: r.variants.x, unchanged: r.variants.x === t };
}

/** Posts one message to a chat. Replaced when photos or videos are attached. */
export type Post = (chatId: string, text: string) => Promise<{ message_id: number }>;

async function sendOnce(post: Post, chatId: string, text: string): Promise<{ message_id: number }> {
  try {
    return await post(chatId, text);
  } catch (e) {
    if (!(e instanceof RetryAfter) || e.retryAfter > 30) throw e;
    await new Promise((r) => setTimeout(r, (e.retryAfter + 1) * 1000));
    return post(chatId, text);
  }
}

/**
 * Posts to a CRM-linked chat (an active TelegramGroup). Idempotent on requestId (the delivery id): a retry
 * of something already posted returns the first message id and posts nothing. The owner's own groups can
 * never be reached from here.
 */
export async function sendToChat(chatIdIn: string, text: string, requestId: string, withMedia?: Post): Promise<{ message_id: number; duplicate?: boolean }> {
  ensureConfigured();
  let chatId = String(chatIdIn ?? "").trim();
  if (!/^(-?\d{1,20}|@[A-Za-z0-9_]{4,64})$/.test(chatId)) throw new BotError(400, "bad_chat_id");
  if (typeof text !== "string" || (!text.trim() && !withMedia) || text.length > (withMedia ? 1024 : 4096)) throw new BotError(400, "bad_text");
  if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > 128) throw new BotError(400, "bad_request_id");

  const claim = await repo().sends.claim(requestId, chatId, SEND_STALE_MS);
  if (claim.state === "sent") return { message_id: claim.messageId, duplicate: true };
  if (claim.state === "reused") throw new BotError(409, "request_id_reused");
  if (claim.state === "busy") throw new BotError(409, "in_progress");

  let posted = false;
  try {
    if (!(await crm().isLinked(chatId))) throw new BotError(404, "unknown_group");
    const post: Post = withMedia ?? tg.sendMessage;
    let msg: { message_id: number };
    try {
      msg = await sendOnce(post, chatId, text);
    } catch (e) {
      if (!(e instanceof ChatMigrated)) throw e;
      await migrateChat(chatId, e.newChatId);
      chatId = e.newChatId;
      msg = await sendOnce(post, chatId, text);
    }
    posted = true;
    await repo().sends.done(requestId, chatId, msg.message_id);
    return { message_id: msg.message_id };
  } catch (e) {
    if (e instanceof BotError) throw e;
    if (e instanceof RetryAfter) throw new BotError(429, "rate_limited");
    if (e instanceof Forbidden || (e instanceof BadRequest && /chat not found/i.test(e.message))) {
      await crm().removed(chatId, "bot_removed_or_blocked");
      throw new BotError(403, "bot_removed_or_blocked");
    }
    if (e instanceof BadRequest) throw new BotError(400, `telegram_bad_request: ${e.message}`.slice(0, 200));
    // timeouts included: the message may or may not have been posted
    if (e instanceof TelegramError) throw new BotError(e instanceof NetworkError ? 0 : 502, "telegram_error");
    throw e;
  } finally {
    if (!posted) await repo().sends.release(requestId).catch(() => undefined);
  }
}

/** Looks a chat up by "@username" or id: can the bot post there? null = not found / bot not in it. */
export async function inspectChat(ref: string): Promise<tg.ChatInspection | null> {
  ensureConfigured();
  try {
    return await tg.inspectChat(ref);
  } catch (e) {
    if (e instanceof RetryAfter) throw new BotError(429, "rate_limited");
    if (e instanceof TelegramError) throw new BotError(0, "telegram_unreachable");
    throw e;
  }
}

/** The bot leaves a chat. Already out of it counts as done. */
export async function leaveChat(chatId: string): Promise<void> {
  ensureConfigured();
  try {
    await tg.leaveChat(chatId);
  } catch (e) {
    if (e instanceof Forbidden || e instanceof BadRequest) return;
    if (e instanceof TelegramError) throw new BotError(502, "telegram_error");
    throw e;
  }
}

/** The bot's @username (resolved from Telegram for the active token). */
export function botUsername(): string {
  const u = tg.cachedUsername();
  if (!u || !botConfigured()) throw new BotError(0, "bot_not_configured");
  return u;
}
export async function resolveBotUsername(): Promise<string> {
  ensureConfigured();
  try {
    return (await tg.getMe()).username;
  } catch {
    return botUsername();
  }
}

/** Opens Telegram's "add bot as channel admin" screen with posting rights. */
export const channelAddLink = async () => `https://t.me/${await resolveBotUsername()}?startchannel&admin=post_messages+edit_messages+delete_messages+invite_users`;
/** Opens the bot with a connect request. Pressing Start proves which Telegram account is connecting. */
export const connectLink = async (token: string) => `https://t.me/${await resolveBotUsername()}?start=connect_${token}`;
/** Is this Telegram user an admin of the chat? */
export async function isChatAdmin(chatId: string, userId: string): Promise<boolean> {
  ensureConfigured();
  try {
    return ["creator", "administrator"].includes((await tg.getChatMember(chatId, Number(userId))).status);
  } catch (e) {
    if (e instanceof BadRequest || e instanceof Forbidden) return false;
    throw new BotError(0, "telegram_unreachable");
  }
}
/** Group link: Telegram sends "/start TOKEN" in the picked group. */
export const groupAddLink = async (token: string) => `https://t.me/${await resolveBotUsername()}?startgroup=${token}&admin=post_messages`;
