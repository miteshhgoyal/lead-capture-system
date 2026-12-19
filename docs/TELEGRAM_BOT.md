# Telegram bot (in-house)

The whole bot lives in `bot/` and is served at **freecourselink.com/bot/\*** (`app/bot/[...path]/route.ts` → `bot/routes.ts`).
It replaces the old bot.fcl.com Python service; same features, same env names.

| File | What |
|---|---|
| `config.ts` | env |
| `telegram.ts` | Telegram Bot API client |
| `repo.ts` | storage: `bot_chats`, `bot_config`, `bot_sends` (30-day TTL), `bot_updates` (2-day TTL) |
| `rewrite.ts` | Gemini rewrites |
| `crm.ts` | bridge to the CRM (`TelegramGroup`, partner matching via `attachChannel`) |
| `chats.ts` | bot added/removed, migrations, `/start TOKEN`, sweeper |
| `owner.ts` | owner menu in Telegram (OWNER_ID) |
| `dispatch.ts` | update → handler |
| `service.ts` | what the CRM calls: `rewrite`, `sendToChat` (idempotent), `inspectChat`, `leaveChat`, links, `BotError` |
| `lifecycle.ts` | webhook registration, dev polling, status |
| `routes.ts` | `/bot/webhook`, `/bot/status`, `/bot/setup`, `/bot/cron`, `/bot/health` |
| `ui/BotPanel.tsx` | Admin → Telegram → Bot tab |

## How it runs
- **Webhook**: in production the site registers `NEXT_PUBLIC_SITE_URL/bot/webhook` with Telegram on start
  (Admin → Telegram → Bot shows status and has a "Connect webhook" button). Updates are answered at once and handled after;
  duplicates are ignored. No background loop; works with several instances.
- **Channels connect instantly** when a partner makes the bot an admin with "Post messages". Losing rights / removal disconnects.
- **Owner menu** (DM from OWNER_ID): message → pick groups → per-group Gemini rewrite → preview/send; `/groups /check /status
  /styles /setstyles /resetstyles /cancel`. Drafts are stored; a double tap on Send posts once.
- **Stranger-added groups** are left after `LINK_TIMEOUT`.
- **CRM sends** only reach active `TelegramGroup` chats, never the owner's groups; idempotent per delivery id.

## Env
`BOT_TOKEN`, `OWNER_ID`, `GEMINI_API_KEY`, `REWRITE_MODEL`, `NEXT_PUBLIC_SITE_URL` (https). Optional: `SEND_DELAY`, `LINK_TIMEOUT`,
`BOT_MODE` (`webhook` | `polling` for local dev with a test bot | `off`), `BOT_WEBHOOK_SECRET`, `BOT_CRON_SECRET`
(else `TELEGRAM_CRON_SECRET`). Not used any more: `BOT_API_URL`, `BOT_API_KEY`, `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_SECRET`.

## Switching over
1. Stop the bot.fcl.com service.
2. `pnpm bot:import ../bot.fcl.com/data.json` (owner groups, styles, pending groups, send history).
3. Deploy / restart the site → it sets the webhook. Check Admin → Telegram → Bot.
4. Optional cron every 5–15 min: `GET /bot/cron` with `Authorization: Bearer $TELEGRAM_CRON_SECRET`.
