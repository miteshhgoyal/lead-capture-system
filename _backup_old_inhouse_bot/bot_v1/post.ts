/**
 * Posts a message to a connected chat. Goes through the bot's send first (idempotent on request_id, see
 * bot/api.ts); when the bot does not know the chat (it never saw a /start there — channels connected by the
 * site's own check), posts directly through the Telegram Bot API with the same BOT_TOKEN.
 */
import { BotError, sendToGroup } from "../bot";
import { TelegramApiError, directConfigured, sendDirect } from "./direct";

function toBotError(e: unknown): BotError {
  if (!(e instanceof TelegramApiError)) return new BotError(0, "telegram_unreachable");
  if (e.code === 403) return new BotError(403, "bot_removed_or_blocked");
  if (e.code === 400 && /chat not found|not enough rights|need administrator/i.test(e.description)) return new BotError(404, "unknown_group");
  if (e.code === 429) return new BotError(429, "rate_limited");
  if (e.code === 0) return new BotError(0, e.description);
  return new BotError(e.code >= 500 ? 502 : 400, e.description.slice(0, 200));
}

export async function postToChat(chatId: string, text: string, requestId: string): Promise<{ message_id: number }> {
  const viaBot = async () => sendToGroup(chatId, text, requestId);
  try {
    return await viaBot();
  } catch (e) {
    const unknownToBot = e instanceof BotError && (e.status === 404 || e.status === 400 || e.code === "unknown_group" || e.code === "bot_not_configured");
    if (!unknownToBot || !directConfigured()) throw e;
  }
  try {
    return await sendDirect(chatId, text);
  } catch (e) {
    throw toBotError(e);
  }
}
