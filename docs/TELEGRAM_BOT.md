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

## Messages, own bots and channel analytics

Admin pages: Messages, Analytics, Bynix links, Overview. Sub-admins see only themselves and the people below them.

### Setup

1. Server: set `APP_ENCRYPTION_KEY` (64 hex characters), `NEXT_PUBLIC_SITE_URL` (public HTTPS address), and for views `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` from https://my.telegram.org.
2. Bot: everyone uses the company bot (`BOT_TOKEN`). Sub-admins see its name, never its token.
3. Channel: Messages > Bots and channels > Connect a channel. Tap Start in the bot, then Add to my channel. Start ties the request to that Telegram account, and only a channel that account adds the bot to is connected.
   - A channel has one owner and one bot. Someone else can connect it only after the owner disconnects it, and then starts with empty numbers.
   - An own bot is optional: paste its token there and add it to a channel that is not connected yet. This replaces any webhook the bot had. A second bot leaves the channel by itself.
   - A partner connects the same way in the partner portal. A landing page that links to a channel does not prove ownership.
4. Views: sign in there with a Telegram account that is an admin of the channels.
5. People: share `t.me/<bot>?start=<code>` (Bynix links > Tracking links). A bot can only message people who pressed Start.

### How it runs

- In production the server sends due messages every 20 seconds and takes channel snapshots every 3 hours. On hosting that sleeps, call `/api/telegram/cron` every minute with `CRON_SECRET`.
- The company bot is shared: senders with due messages take turns of up to 5 seconds, and all servers together stay below Telegram's limit of about 30 messages a second.
- On start the server clears the second bot of channels stored before the one-bot rule. The company bot stays; history and numbers are not touched.
- A message can carry up to 10 photos or videos (48 MB in total, text up to 1024 characters), or one GIF. Files are uploaded to Telegram once per bot and removed from the database 60 days after the message.
- "Not confirmed" means Telegram's answer was lost. It is not repeated automatically, because that could deliver it twice.
- Growth, joins and retention start on the day a channel is connected. Missing numbers are shown as "Not available".
- Telegram gives official join and leave statistics only for larger channels; for others the bot counts them.
