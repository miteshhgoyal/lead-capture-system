/**
 * Telegram broadcast bot, fully inside the site. Server-only.
 *
 *   config.ts     env (same names as the old bot.fcl.com service)
 *   telegram.ts   Telegram Bot API client
 *   repo.ts       storage (bot_chats, bot_config, bot_sends, bot_updates)
 *   rewrite.ts    Gemini rewrites
 *   crm.ts        bridge to the CRM's TelegramGroup / partner matching
 *   chats.ts      joins/leaves, migrations, /start TOKEN links, sweeper
 *   owner.ts      owner menu in Telegram
 *   dispatch.ts   update → handler
 *   service.ts    what the CRM calls (rewrite, sendToChat, inspectChat, leaveChat, links)
 *   lifecycle.ts  webhook registration / dev polling / status
 *   routes.ts     /bot/* HTTP routes
 *   ui/           admin panel
 */
export {
  BotError,
  botUsername,
  channelAddLink,
  connectLink,
  isChatAdmin,
  groupAddLink,
  inspectChat,
  leaveChat,
  resolveBotUsername,
  rewrite,
  sendToChat,
} from "./service";
export { botConfigured } from "./config";
