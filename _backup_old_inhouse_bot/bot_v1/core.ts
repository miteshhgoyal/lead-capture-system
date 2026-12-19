/**
 * Shared pieces of the bot (bot.py: storage helpers, CRM events, group info, delivery, owner-menu views).
 */
import { handleBotEvent, type BotEventResult } from "@/lib/telegram/bot-events";
import { sendDelayMs } from "./config";
import { load, save, type BotData, type Draft } from "./store";
import * as tg from "./telegram";
import { B, BadRequest, ChatMigrated, Forbidden, RetryAfter, TelegramError, markup, type Keyboard, type TgCallbackQuery } from "./telegram";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Run a promise in the background; errors are logged, never thrown. */
export function spawn(p: Promise<unknown>): void {
  p.catch((e) => console.error("[bot] background task failed:", errText(e)));
}

// -------------------------------------------------------------- CRM events
/**
 * Tells the CRM about a bot event (bot.py: post_crm). The CRM now lives in the same app, so this calls
 * lib/telegram/bot-events.ts directly instead of a signed HTTP webhook. Returns the CRM's answer, or null if
 * it failed every attempt (e.g. the database is down). Errors are retried with a growing delay.
 */
let crmHandler: (event: string, data: Record<string, unknown>) => Promise<BotEventResult> = handleBotEvent;
/** Tests: replace the CRM side. */
export function setCrmHandler(fn: typeof crmHandler | null): void {
  crmHandler = fn ?? handleBotEvent;
}

export async function postCrm(event: string, payload: Record<string, unknown>, retries = 1): Promise<BotEventResult | null> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await crmHandler(event, payload);
    } catch (e) {
      console.warn(`[bot] CRM event ${event} failed (attempt ${attempt + 1}):`, errText(e));
    }
    if (attempt < retries - 1) await sleep(2000 * 2 ** attempt);
  }
  return null;
}

// -------------------------------------------------------------- storage helpers
/** A group was upgraded to a supergroup: move its entries to the new chat id. Returns true if it was a CRM group. */
export function migrateGroup(data: BotData, oldId: string | number, newId: string | number): boolean {
  const o = String(oldId);
  const n = String(newId);
  let wasCrm = false;
  for (const key of ["groups", "crm_groups"] as const) {
    const title = data[key][o];
    if (title !== undefined) {
      delete data[key][o];
      if (!(n in data[key])) data[key][n] = title;
      wasCrm = wasCrm || key === "crm_groups";
    }
  }
  const style = data.group_styles[o];
  delete data.group_styles[o];
  if (style && !(n in data.group_styles)) data.group_styles[n] = style;
  const pend = data.pending[o];
  delete data.pending[o];
  if (pend && !(n in data.pending)) data.pending[n] = pend;
  return wasCrm;
}

export async function applyMigration(data: BotData, oldId: string | number, newId: string | number): Promise<void> {
  const wasCrm = migrateGroup(data, oldId, newId);
  await save(data);
  if (wasCrm) spawn(postCrm("group_migrated", { old_chat_id: String(oldId), new_chat_id: String(newId) }, 4));
}

/** Forget a group everywhere. Tells the CRM if it was a CRM group. */
export async function dropGroup(data: BotData, cid: string, notify = true): Promise<void> {
  const wasCrm = cid in data.crm_groups;
  const title = data.crm_groups[cid] || data.groups[cid] || cid;
  delete data.groups[cid];
  delete data.group_styles[cid];
  delete data.crm_groups[cid];
  delete data.pending[cid];
  await save(data);
  if (wasCrm && notify) spawn(postCrm("group_removed", { chat_id: cid, title }, 4));
}

export const short = (text: string, n = 28) => (text.length <= n ? text : text.slice(0, n - 1) + "…");

export function label(data: BotData, cid: string): string {
  const title = data.groups[cid] ?? cid;
  const dup = Object.values(data.groups).filter((t) => t === title).length > 1;
  let s = short(title) + (dup ? ` (${cid.slice(-4)})` : "");
  if (cid in data.group_styles) s += " 🎨";
  return s;
}

// -------------------------------------------------------------- group info
export type GroupInfo =
  | { ok: true; title: string; type: string; members: number; status: string; can_post: boolean }
  | { ok: false; error: string; migrated?: boolean };

export async function groupInfo(data: BotData, cid: string, botId: number): Promise<GroupInfo> {
  let chat: tg.TgChat;
  let count: number;
  let me: tg.TgChatMember;
  try {
    chat = await tg.getChat(cid);
    count = await tg.getChatMemberCount(cid);
    me = await tg.getChatMember(cid, botId);
  } catch (e) {
    if (e instanceof ChatMigrated) {
      await applyMigration(data, cid, e.newChatId);
      return { ok: false, migrated: true, error: "group was upgraded to a supergroup (list updated, check again)" };
    }
    if (e instanceof TelegramError) return { ok: false, error: e.message };
    throw e;
  }
  let canPost = true;
  if (me.status === "left" || me.status === "kicked") canPost = false;
  else if (me.status === "restricted" && me.can_send_messages === false) canPost = false;
  if (chat.title) {
    for (const key of ["groups", "crm_groups"] as const) {
      if (cid in data[key] && data[key][cid] !== chat.title) data[key][cid] = chat.title;
    }
  }
  return { ok: true, title: chat.title || cid, type: chat.type, members: count, status: me.status, can_post: canPost };
}

// -------------------------------------------------------------- delivery (owner menu)
export async function deliver(variants: Record<string, string>): Promise<string> {
  const data = await load();
  let ok = 0;
  const failed: string[] = [];
  for (const [chatId, msg] of Object.entries(variants)) {
    const title = data.groups[chatId] ?? chatId;
    try {
      try {
        await tg.sendMessage(chatId, msg);
      } catch (e) {
        if (!(e instanceof RetryAfter)) throw e;
        await sleep((e.retryAfter + 1) * 1000);
        await tg.sendMessage(chatId, msg);
      }
      ok++;
    } catch (e) {
      if (e instanceof ChatMigrated) {
        await applyMigration(data, chatId, e.newChatId);
        try {
          await tg.sendMessage(e.newChatId, msg);
          ok++;
        } catch (e2) {
          failed.push(`${title}: ${errText(e2)}`);
        }
      } else if (e instanceof Forbidden || e instanceof BadRequest) {
        failed.push(`${title}: ${e.message}`);
        if (e instanceof Forbidden) {
          delete data.groups[chatId];
          delete data.group_styles[chatId];
          await save(data);
        }
      } else if (e instanceof TelegramError) {
        failed.push(`${title}: ${e.message}`);
      } else throw e;
    }
    await sleep(sendDelayMs());
  }
  await save(data);
  let report = `Sent to ${ok}/${Object.keys(variants).length} groups.`;
  if (failed.length) report += "\nFailed:\n" + failed.map((f) => `- ${f}`).join("\n");
  return report;
}

// -------------------------------------------------------------- views
export function draftView(data: BotData, draft: Draft, note = ""): [string, Keyboard] {
  const ids = Object.keys(data.groups);
  draft.selected = new Set([...draft.selected].filter((c) => ids.includes(c)));
  const sel = draft.selected;
  const rows = ids.map((cid) => [B(`${sel.has(cid) ? "✅" : "⬜"} ${label(data, cid)}`, `t:${cid}`)]);
  rows.push([B("Select all", "all"), B("Clear", "none")]);
  rows.push([B(`Rewrite: ${draft.rewrite ? "ON" : "OFF (send as typed)"}`, "rw")]);
  rows.push([B("👁 Preview", "pv"), B(`🚀 Send (${sel.size})`, "go")]);
  rows.push([B("✖ Cancel", "x")]);
  const text =
    (note ? `${note}\n\n` : "") +
    `Your message:\n\n${draft.text}\n\nChoose the groups to send to (${sel.size}/${ids.length} selected). 🎨 = group has its own style.`;
  return [text.slice(0, 4000), markup(rows)];
}

export function groupsView(data: BotData): [string, Keyboard | undefined] {
  const ids = Object.keys(data.groups);
  if (!ids.length) return ["No groups yet. Add me to a group first.", undefined];
  return [`${ids.length} groups. Tap one to manage it.`, markup(ids.map((cid) => [B(label(data, cid), `g:${cid}`)]))];
}

export async function detailView(data: BotData, cid: string, botId: number): Promise<[string, Keyboard | undefined]> {
  const info = await groupInfo(data, cid, botId);
  await save(data);
  if (!(cid in data.groups)) return groupsView(data);
  const title = data.groups[cid] ?? cid;
  const style = data.group_styles[cid];
  const lines = [`📌 ${title}`, `ID: ${cid}`];
  if (info.ok) {
    lines.push(`Type: ${info.type}`, `Members: ${info.members}`, `Bot status: ${info.status}`, `Can post: ${info.can_post ? "yes" : "NO"}`);
  } else {
    lines.push(`⚠️ Problem: ${info.error}`);
  }
  lines.push(`Style: ${style ? style : "random from the style pool"}`);
  const rows = [
    [B("🎨 Set style", `gs:${cid}`), B("Clear style", `gc:${cid}`)],
    [B("📝 Send a custom message here", `gm:${cid}`)],
    [B("🚪 Leave group", `gl:${cid}`), B("🗑 Remove from list", `gr:${cid}`)],
    [B("◀ Back", "gb")],
  ];
  return [lines.join("\n"), markup(rows)];
}

/** Edits the message a button was pressed on; "message is not modified" is not an error. */
export async function edit(q: TgCallbackQuery, text: string, kb?: Keyboard): Promise<void> {
  if (!q.message) return;
  try {
    await tg.editMessageText(q.message.chat.id, q.message.message_id, text.slice(0, 4000), kb);
  } catch (e) {
    if (!(e instanceof BadRequest && e.message.toLowerCase().includes("not modified"))) throw e;
  }
}
