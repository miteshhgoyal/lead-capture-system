/**
 * What bot.py served over HTTP to the CRM (POST /rewrite, POST /send, GET /groups/{id}, POST /groups/{id}/leave),
 * as plain functions. lib/bot.ts calls these in-process; the answers keep the old HTTP status + JSON body so
 * the CRM code (deliveries, detect, disconnect) works unchanged.
 */
import { DEFAULT_STYLES, MAX_SENT_KEEP, botConfigured } from "./config";
import { applyMigration, dropGroup, groupInfo } from "./core";
import { botMe } from "./handlers";
import { buildVariants, withRewriteSlot } from "./rewrite";
import { load, rt, save } from "./store";
import * as tg from "./telegram";
import { BadRequest, ChatMigrated, Forbidden, RetryAfter, TelegramError } from "./telegram";

export interface ApiResult {
  status: number;
  body: { ok: boolean; error?: string; detail?: string; [k: string]: unknown };
}

const ok = (body: Record<string, unknown> = {}): ApiResult => ({ status: 200, body: { ok: true, ...body } });
const jerr = (status: number, code: string, detail?: string): ApiResult => ({
  status,
  body: { ok: false, error: code, ...(detail ? { detail } : {}) },
});

/** Unexpected exceptions become a 500, like bot.py's auth_middleware. */
async function guarded(name: string, fn: () => Promise<ApiResult>): Promise<ApiResult> {
  if (!botConfigured()) return jerr(503, "bot_not_configured");
  try {
    return await fn();
  } catch (e) {
    console.error(`[bot] API error on ${name}:`, e);
    return jerr(500, "internal_error");
  }
}

export function apiRewrite(text: unknown, style: unknown): Promise<ApiResult> {
  return guarded("/rewrite", async () => {
    if (typeof text !== "string" || !text.trim() || text.length > 4000) return jerr(400, "bad_text");
    const t = text.trim();
    const s = typeof style === "string" && style.trim() ? style.trim().slice(0, 300) : DEFAULT_STYLES[0];
    const [variants, failed] = await withRewriteSlot(() => buildVariants(t, { styles: [s], group_styles: {} }, ["x"]));
    if (failed) return jerr(502, "rewrite_failed");
    const out = variants.x;
    // "unchanged" lets the CRM show a hint if the model just echoed the message back
    return ok({ text: out, unchanged: out === t });
  });
}

async function tgSend(chatId: string, text: string): Promise<tg.TgMessage> {
  try {
    return await tg.sendMessage(chatId, text);
  } catch (e) {
    if (!(e instanceof RetryAfter) || e.retryAfter > 30) throw e;
    await new Promise((r) => setTimeout(r, (e.retryAfter + 1) * 1000));
    return tg.sendMessage(chatId, text);
  }
}

export function apiSend(chatIdIn: unknown, text: unknown, rid: unknown): Promise<ApiResult> {
  return guarded("/send", async () => {
    let chatId = String(chatIdIn ?? "").trim();
    if (!/^-?\d{1,20}$/.test(chatId)) return jerr(400, "bad_chat_id");
    if (typeof text !== "string" || !text.trim() || text.length > 4096) return jerr(400, "bad_text");
    if (typeof rid !== "string" || rid.length < 1 || rid.length > 128) return jerr(400, "bad_request_id");

    const data = await load();
    const done = data.sent[rid];
    if (done) {
      // retry of something already posted: answer with the original result, post nothing
      if (done.chat_id !== chatId) return jerr(409, "request_id_reused");
      return ok({ message_id: done.message_id, duplicate: true });
    }
    if (!(chatId in data.crm_groups)) return jerr(404, "unknown_group");
    const inflight = rt().inflight;
    if (inflight.has(rid)) return jerr(409, "in_progress");

    inflight.add(rid);
    try {
      let msg: tg.TgMessage;
      try {
        msg = await tgSend(chatId, text);
      } catch (e) {
        if (!(e instanceof ChatMigrated)) throw e;
        await applyMigration(data, chatId, e.newChatId);
        chatId = e.newChatId;
        msg = await tgSend(chatId, text);
      }
      data.sent[rid] = { chat_id: chatId, message_id: msg.message_id, ts: Math.floor(Date.now() / 1000) };
      const keys = Object.keys(data.sent);
      for (let i = 0; i < keys.length - MAX_SENT_KEEP; i++) delete data.sent[keys[i]];
      await save(data);
      return ok({ message_id: msg.message_id });
    } catch (e) {
      if (e instanceof RetryAfter) return jerr(429, "rate_limited");
      if (e instanceof Forbidden) {
        await dropGroup(data, chatId);
        return jerr(403, "bot_removed_or_blocked");
      }
      if (e instanceof BadRequest) {
        if (e.message.toLowerCase().includes("chat not found")) {
          await dropGroup(data, chatId);
          return jerr(403, "bot_removed_or_blocked");
        }
        return jerr(400, "telegram_bad_request", e.message);
      }
      // includes timeouts: the message may or may not have been posted, so it is NOT recorded as sent
      if (e instanceof TelegramError) return jerr(502, "telegram_error", e.name);
      throw e;
    } finally {
      inflight.delete(rid);
    }
  });
}

export function apiGroup(cid: string): Promise<ApiResult> {
  return guarded("/groups", async () => {
    const data = await load();
    if (!(cid in data.crm_groups)) return jerr(404, "unknown_group");
    const info = await groupInfo(data, cid, (await botMe()).id);
    if (!info.ok) {
      if (info.migrated) return jerr(409, "group_migrated");
      return jerr(502, "telegram_error", info.error);
    }
    await save(data);
    return ok({ title: info.title, members: info.members, status: info.status, can_post: info.can_post });
  });
}

export function apiLeave(cid: string): Promise<ApiResult> {
  return guarded("/groups/leave", async () => {
    const data = await load();
    if (!(cid in data.crm_groups)) return jerr(404, "unknown_group");
    try {
      await tg.leaveChat(cid);
    } catch (e) {
      if (!(e instanceof Forbidden || e instanceof BadRequest)) {
        if (e instanceof TelegramError) return jerr(502, "telegram_error", e.name);
        throw e;
      }
      // already out of the group
    }
    await dropGroup(data, cid, false); // the CRM asked for this, no need to tell it back
    return ok();
  });
}
