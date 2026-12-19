/**
 * Minimal Telegram Bot API client for the bot, with the same error kinds python-telegram-bot raised
 * in bot.py (RetryAfter, ChatMigrated, Forbidden, BadRequest, TelegramError), so the logic ports 1:1.
 */
import { botToken } from "./config";

export class TelegramError extends Error {
  constructor(
    message: string,
    readonly code = 0
  ) {
    super(message);
    this.name = "TelegramError";
  }
}
/** Network failure or timeout: the request may or may not have reached Telegram. */
export class NetworkError extends TelegramError {
  constructor(message: string) {
    super(message, 0);
    this.name = "NetworkError";
  }
}
export class RetryAfter extends TelegramError {
  constructor(readonly retryAfter: number) {
    super(`Flood control exceeded. Retry in ${retryAfter} seconds`, 429);
    this.name = "RetryAfter";
  }
}
export class ChatMigrated extends TelegramError {
  constructor(readonly newChatId: string) {
    super(`Group migrated to supergroup. New chat id: ${newChatId}`, 400);
    this.name = "ChatMigrated";
  }
}
export class Forbidden extends TelegramError {
  constructor(message: string) {
    super(message, 403);
    this.name = "Forbidden";
  }
}
export class BadRequest extends TelegramError {
  constructor(message: string) {
    super(message, 400);
    this.name = "BadRequest";
  }
}

const strip = (d: string) => d.replace(/^(Bad Request|Forbidden|Error|\[Error\]):\s*/i, "");

export async function call<T>(method: string, params: Record<string, unknown> = {}, timeoutMs = 30_000): Promise<T> {
  const token = botToken();
  if (!token) throw new TelegramError("bot_not_configured");
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new NetworkError(timedOut ? "TimedOut" : "NetworkError");
  }
  const body = (await res.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    error_code?: number;
    description?: string;
    parameters?: { retry_after?: number; migrate_to_chat_id?: number | string };
  } | null;
  if (body?.ok) return body.result as T;
  const code = body?.error_code ?? res.status;
  const desc = strip(body?.description ?? `HTTP ${res.status}`);
  if (body?.parameters?.migrate_to_chat_id !== undefined) throw new ChatMigrated(String(body.parameters.migrate_to_chat_id));
  if (body?.parameters?.retry_after !== undefined) throw new RetryAfter(Number(body.parameters.retry_after));
  if (code === 403) throw new Forbidden(desc);
  if (code === 400) throw new BadRequest(desc);
  throw new TelegramError(desc, code);
}

// ---------------------------------------------------------------- types (only the fields the bot uses)
export interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  username?: string;
}
export interface TgChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
  title?: string;
  username?: string;
}
export interface TgEntity {
  type: string;
  offset: number;
  length: number;
}
export interface TgMessage {
  message_id: number;
  chat: TgChat;
  from?: TgUser;
  sender_chat?: TgChat;
  text?: string;
  entities?: TgEntity[];
  migrate_to_chat_id?: number;
}
export interface TgChatMember {
  status: "creator" | "administrator" | "member" | "restricted" | "left" | "kicked";
  user?: TgUser;
  can_send_messages?: boolean;
  can_post_messages?: boolean;
}
export interface TgCallbackQuery {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
}
export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  edited_message?: TgMessage;
  callback_query?: TgCallbackQuery;
  my_chat_member?: { chat: TgChat; from?: TgUser; new_chat_member: TgChatMember; old_chat_member?: TgChatMember };
}
export interface Button {
  text: string;
  callback_data: string;
}
export type Keyboard = { inline_keyboard: Button[][] };

export const B = (text: string, callback_data: string): Button => ({ text, callback_data });
export const markup = (rows: Button[][]): Keyboard => ({ inline_keyboard: rows });

// ---------------------------------------------------------------- methods
export const getMe = () => call<TgUser & { username: string }>("getMe", {}, 15_000);

export const sendMessage = (chatId: string | number, text: string, replyMarkup?: Keyboard) =>
  call<TgMessage>("sendMessage", { chat_id: chatId, text, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });

export const editMessageText = (chatId: string | number, messageId: number, text: string, replyMarkup?: Keyboard) =>
  call<TgMessage | true>("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });

export const answerCallbackQuery = (id: string) => call<true>("answerCallbackQuery", { callback_query_id: id }, 10_000);
export const getChat = (chatId: string | number) => call<TgChat>("getChat", { chat_id: chatId }, 15_000);
export const getChatMemberCount = (chatId: string | number) => call<number>("getChatMemberCount", { chat_id: chatId }, 15_000);
export const getChatMember = (chatId: string | number, userId: number) =>
  call<TgChatMember>("getChatMember", { chat_id: chatId, user_id: userId }, 15_000);
export const leaveChat = (chatId: string | number) => call<true>("leaveChat", { chat_id: chatId }, 15_000);
export const deleteWebhook = () => call<true>("deleteWebhook", { drop_pending_updates: false }, 15_000);
export const getUpdates = (offset: number, timeoutSec: number) =>
  call<TgUpdate[]>(
    "getUpdates",
    { offset, timeout: timeoutSec, allowed_updates: ["message", "edited_message", "callback_query", "my_chat_member"] },
    (timeoutSec + 15) * 1000
  );

export function retrySecs(e: RetryAfter): number {
  return e.retryAfter;
}
