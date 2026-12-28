/** Routes one Telegram update to its handler (same order bot.py registered its handlers). */
import { linkGroup, migrateChat, trackChat } from "./chats";
import { isOwner, ownerCallback, ownerCommands, ownerHelp, ownerMessage } from "./owner";
import { ownerId } from "./config";
import { crm } from "./crm";
import { repo } from "./repo";
import { channelAddLink } from "./service";
import * as tg from "./telegram";
import type { TgMessage, TgUpdate } from "./telegram";

/** "/start@MyBot TOKEN" → {cmd:"start", args:["TOKEN"]}. null for non-commands and commands for another bot. */
export function parseCommand(msg: TgMessage, botUsername: string): { cmd: string; args: string[] } | null {
  const text = msg.text ?? "";
  const ent = msg.entities?.find((e) => e.type === "bot_command" && e.offset === 0);
  if (!ent) return null;
  const [cmd, at] = text.slice(1, ent.length).split("@");
  if (at && at.toLowerCase() !== botUsername.toLowerCase()) return null;
  return { cmd: cmd.toLowerCase(), args: text.slice(ent.length).trim().split(/\s+/).filter(Boolean) };
}

async function onMessage(msg: TgMessage, subscribed: boolean): Promise<void> {
  if (msg.migrate_to_chat_id) return migrateChat(msg.chat.id, msg.migrate_to_chat_id);
  const isPrivate = msg.chat.type === "private";
  const isGroup = msg.chat.type === "group" || msg.chat.type === "supergroup";
  const isCommand = !!msg.entities?.some((e) => e.type === "bot_command" && e.offset === 0);
  if (!isCommand) {
    if (isPrivate && msg.text && isOwner(msg.from, msg.chat)) await ownerMessage(msg);
    return;
  }
  const cmd = parseCommand(msg, (await tg.getMe()).username);
  if (!cmd) return;
  if (cmd.cmd === "start" && isGroup) return linkGroup(msg, cmd.args);
  if (!isPrivate) return;
  if (cmd.cmd === "stop") {
    await tg.sendMessage(msg.chat.id, "You won't get any more messages from this bot. Send /start to turn them on again.");
    return;
  }
  const connect = cmd.cmd === "start" ? /^connect_([A-Za-z0-9_-]{16,64})$/.exec(cmd.args[0] ?? "") : null;
  if (connect && msg.from) {
    const r = await crm().bind?.(connect[1], msg.from);
    if (!r?.ok) return void (await tg.sendMessage(msg.chat.id, "This connect link no longer works. Ask for a new one, or press Connect in your dashboard again."));
    await tg.sendMessage(msg.chat.id, `${r.lasting ? "Every channel" : "The next channel"} you add me to will be connected to ${r.name}'s account. If you did not ask for this, do not continue.\n\nTap the button, choose your channel and keep the rights as they are.`, {
      inline_keyboard: [[{ text: "Add to my channel", url: await channelAddLink() }]],
    });
    return;
  }
  if (cmd.cmd === "start" || cmd.cmd === "help") {
    if (isOwner(msg.from, msg.chat)) return ownerHelp(msg);
    if (subscribed) return void (await tg.sendMessage(msg.chat.id, "You're in! Updates will arrive in this chat. Send /stop at any time to turn them off."));
    await tg.sendMessage(msg.chat.id, "To connect your channel, use the Telegram page in your partner portal.");
    return;
  }
  const h = ownerCommands[cmd.cmd];
  if (h && isOwner(msg.from, msg.chat)) await h(msg);
}

/**
 * Handles one update. With `dedupe` (webhook), an update Telegram delivers twice is handled once.
 * Errors are logged, never thrown: one bad update must not block the others.
 */
export async function processUpdate(u: TgUpdate, opts: { dedupe?: boolean } = {}): Promise<void> {
  try {
    if (opts.dedupe && !(await repo().updates.firstSeen(u.update_id))) return;
    // Statistics must never get in the way of the bot itself.
    const subscribed = await Promise.resolve(crm().record?.(u)).catch((e) => void console.error("[bot] could not record update:", e instanceof Error ? e.message : e));
    if (u.my_chat_member) await trackChat(u.my_chat_member);
    else if (u.callback_query) {
      const q = u.callback_query;
      await tg.answerCallbackQuery(q.id).catch(() => undefined);
      if (ownerId() && q.from.id === ownerId()) await ownerCallback(q);
    } else if (u.message) await onMessage(u.message, subscribed === true);
  } catch (e) {
    console.error(`[bot] update ${u.update_id} failed:`, e);
  }
}
