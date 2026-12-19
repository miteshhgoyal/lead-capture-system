/**
 * Direct Telegram Bot API access from the site (server-only), using BOT_TOKEN (TELEGRAM_BOT_TOKEN also works) —
 * the token of the broadcast bot that runs inside this app (bot/).
 *
 * Why: Telegram sends a bot no "/start" when it is added to a *channel*, so the bot
 * cannot tell the site which partner added it. With the token, the site checks Telegram itself
 * ("is our bot an admin of @channel?") and connects the channel the moment it is added.
 * getChat / getChatMember / sendMessage do not interfere with the bot's own polling or webhook.
 */

export class TelegramApiError extends Error {
  constructor(
    readonly code: number,
    readonly description: string
  ) {
    super(description);
    this.name = "TelegramApiError";
  }
}

const token = () => (process.env.BOT_TOKEN ?? process.env.TELEGRAM_BOT_TOKEN ?? "").trim();

export const directConfigured = (): boolean => !!token();

async function tg<T>(method: string, params: Record<string, unknown>, timeoutMs = 10_000): Promise<T> {
  const t = token();
  if (!t) throw new TelegramApiError(0, "telegram_token_not_configured");
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${t}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new TelegramApiError(0, "telegram_unreachable");
  }
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; error_code?: number; description?: string };
  if (!body.ok) throw new TelegramApiError(body.error_code ?? res.status, body.description ?? `telegram_${res.status}`);
  return body.result as T;
}

let botId: number | null = null;
async function getBotId(): Promise<number> {
  if (botId) return botId;
  const me = await tg<{ id: number }>("getMe", {});
  botId = me.id;
  return botId;
}

export interface ChannelInspection {
  chatId: string;
  title: string;
  username: string | null;
  type: "channel" | "group" | "supergroup" | "private";
  /** Our bot's membership: administrator, member, left, kicked … */
  botStatus: string;
  canPost: boolean;
}

/** Looks a chat up by "@username" or numeric id and reports whether our bot can post there. null = not found / bot not in it. */
export async function inspectChat(ref: string): Promise<ChannelInspection | null> {
  let chat: { id: number; type: ChannelInspection["type"]; title?: string; username?: string };
  try {
    chat = await tg("getChat", { chat_id: ref });
  } catch (e) {
    if (e instanceof TelegramApiError && (e.code === 400 || e.code === 403)) return null;
    throw e;
  }
  let status = "left";
  let canPost = false;
  try {
    const m = await tg<{ status: string; can_post_messages?: boolean }>("getChatMember", { chat_id: chat.id, user_id: await getBotId() });
    status = m.status;
    canPost = m.status === "creator" || (m.status === "administrator" && (chat.type !== "channel" || m.can_post_messages === true));
  } catch (e) {
    if (!(e instanceof TelegramApiError && (e.code === 400 || e.code === 403))) throw e;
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

export async function sendDirect(chatId: string, text: string): Promise<{ message_id: number }> {
  return tg<{ message_id: number }>("sendMessage", { chat_id: chatId, text, disable_web_page_preview: false }, 20_000);
}

export async function leaveDirect(chatId: string): Promise<void> {
  await tg("leaveChat", { chat_id: chatId });
}
