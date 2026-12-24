/**
 * Telegram Bot API client. Errors use the same kinds python-telegram-bot raised (RetryAfter, ChatMigrated,
 * Forbidden, BadRequest, NetworkError), so callers can react precisely.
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

/** Calls the Bot API as the company bot (BOT_TOKEN). */
export const call = <T>(method: string, params: Record<string, unknown> = {}, timeoutMs = 30_000): Promise<T> => callAs<T>(botToken(), method, params, timeoutMs);

/** Calls the Bot API with a given token (sub-admins' own bots). The token never appears in errors. */
export async function callAs<T>(token: string, method: string, params: Record<string, unknown> | FormData = {}, timeoutMs = 30_000): Promise<T> {
  if (!token) throw new TelegramError("bot_not_configured");
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      ...(params instanceof FormData ? { body: params } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(params) }),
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
  date?: number;
  text?: string;
  caption?: string;
  entities?: TgEntity[];
  migrate_to_chat_id?: number;
}
export interface TgChatMember {
  status: "creator" | "administrator" | "member" | "restricted" | "left" | "kicked";
  user?: TgUser;
  can_send_messages?: boolean;
  can_post_messages?: boolean;
  can_invite_users?: boolean;
  is_member?: boolean;
}
export interface TgCallbackQuery {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
}
export interface TgChatMemberUpdated {
  chat: TgChat;
  from?: TgUser;
  date?: number;
  new_chat_member: TgChatMember;
  old_chat_member?: TgChatMember;
  invite_link?: { invite_link: string };
}
export interface TgReactionCount {
  chat: TgChat;
  message_id: number;
  date: number;
  reactions: { type: { type: string; emoji?: string; custom_emoji_id?: string }; total_count: number }[];
}
export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
  my_chat_member?: TgChatMemberUpdated;
  chat_member?: TgChatMemberUpdated;
  channel_post?: TgMessage;
  message_reaction_count?: TgReactionCount;
}
export interface Button {
  text: string;
  callback_data?: string;
  /** Opens a link instead of calling back. */
  url?: string;
}
export type Keyboard = { inline_keyboard: Button[][] };
export interface WebhookInfo {
  url: string;
  pending_update_count: number;
  last_error_date?: number;
  last_error_message?: string;
}

export const B = (text: string, callback_data: string): Button => ({ text, callback_data });
export const markup = (rows: Button[][]): Keyboard => ({ inline_keyboard: rows });
export const ALLOWED_UPDATES = ["message", "callback_query", "my_chat_member", "chat_member", "channel_post", "message_reaction_count"];

// ---------------------------------------------------------------- methods
const g = globalThis as unknown as { __fclBotMe?: { token: string; me: { id: number; username: string } } };

/** The bot's own account, cached per token. */
export async function getMe(): Promise<{ id: number; username: string }> {
  const token = botToken();
  if (g.__fclBotMe?.token === token) return g.__fclBotMe.me;
  const me = await call<{ id: number; username: string }>("getMe", {}, 15_000);
  g.__fclBotMe = { token, me: { id: me.id, username: me.username } };
  return g.__fclBotMe.me;
}
export const cachedUsername = (): string | null => (g.__fclBotMe?.token === botToken() ? g.__fclBotMe.me.username : null);

export const sendMessage = (chatId: string | number, text: string, replyMarkup?: Keyboard) =>
  call<TgMessage>("sendMessage", { chat_id: chatId, text, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
export const editMessageText = (chatId: string | number, messageId: number, text: string, replyMarkup?: Keyboard) =>
  call<TgMessage | true>("editMessageText", { chat_id: chatId, message_id: messageId, text, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
export const answerCallbackQuery = (id: string) => call<true>("answerCallbackQuery", { callback_query_id: id }, 10_000);
export const getChat = (chatId: string | number) => call<TgChat>("getChat", { chat_id: chatId }, 15_000);
export const getChatMemberCount = (chatId: string | number) => call<number>("getChatMemberCount", { chat_id: chatId }, 15_000);
export const getChatMember = (chatId: string | number, userId: number) => call<TgChatMember>("getChatMember", { chat_id: chatId, user_id: userId }, 15_000);
export const leaveChat = (chatId: string | number) => call<true>("leaveChat", { chat_id: chatId }, 15_000);

export const getWebhookInfo = () => call<WebhookInfo>("getWebhookInfo", {}, 15_000);
export const setWebhook = (url: string, secret: string) =>
  call<true>("setWebhook", { url, secret_token: secret, allowed_updates: ALLOWED_UPDATES, max_connections: 20 }, 15_000);
export const deleteWebhook = () => call<true>("deleteWebhook", { drop_pending_updates: false }, 15_000);
export const getUpdates = (offset: number, timeoutSec: number) =>
  call<TgUpdate[]>("getUpdates", { offset, timeout: timeoutSec, allowed_updates: ALLOWED_UPDATES }, (timeoutSec + 15) * 1000);

export interface ChatInspection {
  chatId: string;
  title: string;
  username: string | null;
  type: TgChat["type"];
  /** our bot's membership: administrator, member, left, kicked … */
  botStatus: string;
  canPost: boolean;
}

/** Looks a chat up by "@username" or id and reports whether the bot can post there. null = not found / not visible. */
export async function inspectChat(ref: string): Promise<ChatInspection | null> {
  let chat: TgChat;
  try {
    chat = await getChat(ref);
  } catch (e) {
    if (e instanceof BadRequest || e instanceof Forbidden) return null;
    throw e;
  }
  let status = "left";
  let canPost = false;
  try {
    const m = await getChatMember(chat.id, (await getMe()).id);
    status = m.status;
    canPost =
      m.status === "creator" ||
      (m.status === "administrator" && (chat.type !== "channel" || m.can_post_messages === true)) ||
      (chat.type !== "channel" && m.status === "member") ||
      (chat.type !== "channel" && m.status === "restricted" && m.can_send_messages !== false);
  } catch (e) {
    if (!(e instanceof BadRequest || e instanceof Forbidden)) throw e;
  }
  return {
    chatId: String(chat.id),
    title: chat.title ?? "",
    username: chat.username ? chat.username.toLowerCase() : null,
    type: chat.type,
    botStatus: status,
    canPost,
  };
}
