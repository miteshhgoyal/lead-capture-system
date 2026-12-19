/**
 * Runs the bot inside the site: long polling (like bot.py's run_polling) + the 60s sweeper.
 * Started once per Node process from instrumentation.ts. Set BOT_POLLING=false on any other machine that
 * shares the same BOT_TOKEN (e.g. local dev), because Telegram allows only one poller per bot.
 */
import { botConfigured, pollingEnabled } from "./config";
import { errText, sleep } from "./core";
import {
  botMe,
  cmdCancel,
  cmdCheck,
  cmdGroups,
  cmdResetStyles,
  cmdSetStyles,
  cmdStart,
  cmdStatus,
  cmdStyles,
  linkGroup,
  onCallback,
  onMessage,
  onMigrate,
  parseCommand,
  sweepOnce,
  trackGroups,
} from "./handlers";
import { load, rt } from "./store";
import * as tg from "./telegram";
import { RetryAfter, TelegramError, type TgUpdate } from "./telegram";

const OWNER_COMMANDS: Record<string, (m: tg.TgMessage) => Promise<void>> = {
  groups: cmdGroups,
  check: cmdCheck,
  status: cmdStatus,
  styles: cmdStyles,
  setstyles: cmdSetStyles,
  resetstyles: cmdResetStyles,
  cancel: cmdCancel,
};

/** Routes one update to its handler, in the same order bot.py registered them. */
export async function processUpdate(update: TgUpdate): Promise<void> {
  if (update.my_chat_member) return trackGroups(update.my_chat_member);
  if (update.callback_query) return onCallback(update.callback_query);
  const msg = update.message;
  if (!msg) return;
  if (msg.migrate_to_chat_id) return onMigrate(msg);
  const isGroup = msg.chat.type === "group" || msg.chat.type === "supergroup";
  const isPrivate = msg.chat.type === "private";
  const cmd = parseCommand(msg, (await botMe()).username);
  if (cmd) {
    if (cmd.cmd === "start" && isGroup) return linkGroup(msg, cmd.args);
    if ((cmd.cmd === "start" || cmd.cmd === "help") && isPrivate) return cmdStart(msg);
    const h = OWNER_COMMANDS[cmd.cmd];
    if (h) return h(msg);
    return;
  }
  // any message starting with "/" that Telegram marked as a command is not a draft
  if (msg.entities?.some((e) => e.type === "bot_command" && e.offset === 0)) return;
  if (msg.text && isPrivate) return onMessage(msg);
}

async function pollLoop(): Promise<void> {
  const r = rt();
  let offset = 0;
  let backoff = 1000;
  // like bot.py's bootstrap_retries=-1: keep trying until Telegram answers
  for (;;) {
    try {
      const me = await botMe();
      await tg.deleteWebhook(); // polling and a webhook cannot both be active
      await load();
      console.info(`[bot] @${me.username} is running (polling)`);
      break;
    } catch (e) {
      console.warn("[bot] start failed, retrying:", errText(e));
      await sleep(backoff);
      backoff = Math.min(backoff * 2, 60_000);
    }
  }
  backoff = 1000;
  while (!r.stopRequested) {
    let updates: TgUpdate[];
    try {
      updates = await tg.getUpdates(offset, 50);
      backoff = 1000;
    } catch (e) {
      if (e instanceof RetryAfter) await sleep((e.retryAfter + 1) * 1000);
      else {
        if (e instanceof TelegramError && e.code === 409) console.warn("[bot] another process is polling this bot (409). Set BOT_POLLING=false on one of them.");
        else console.warn("[bot] getUpdates failed:", errText(e));
        await sleep(backoff);
        backoff = Math.min(backoff * 2, 30_000);
      }
      continue;
    }
    for (const u of updates) {
      offset = Math.max(offset, u.update_id + 1);
      try {
        await processUpdate(u);
      } catch (e) {
        console.error("[bot] error handling update", u.update_id, e);
      }
    }
  }
}

/** Starts polling + sweeper once per process. No-op when BOT_TOKEN is missing or BOT_POLLING=false. */
export function startBot(): void {
  const r = rt();
  if (r.pollingStarted) return;
  if (!botConfigured()) {
    console.info("[bot] BOT_TOKEN is not set: Telegram bot is off");
    return;
  }
  if (!pollingEnabled()) {
    console.info("[bot] BOT_POLLING=false: not polling Telegram in this process");
    return;
  }
  r.pollingStarted = true;
  r.stopRequested = false;
  void pollLoop().catch((e) => {
    console.error("[bot] polling stopped:", e);
    r.pollingStarted = false;
  });
  r.sweeper = setInterval(() => {
    sweepOnce().catch((e) => console.error("[bot] sweeper error:", errText(e)));
  }, 60_000);
  r.sweeper.unref?.();
}

export function stopBot(): void {
  const r = rt();
  r.stopRequested = true;
  if (r.sweeper) clearInterval(r.sweeper);
  r.sweeper = null;
  r.pollingStarted = false;
}
