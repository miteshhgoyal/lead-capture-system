import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { setCrm } from "../bot/crm";
import { parseCommand, processUpdate } from "../bot/dispatch";
import { label } from "../bot/owner";
import { setRepo } from "../bot/repo";
import { buildVariants } from "../bot/rewrite";
import { handleBotRoute } from "../bot/routes";
import { BotError, inspectChat, leaveChat, rewrite, sendToChat } from "../bot/service";
import { sweep } from "../bot/chats";
import { webhookSecret } from "../bot/config";
import type { TgUpdate } from "../bot/telegram";
import { fakeCrm, fakeTelegram, memoryRepo } from "./helpers/bot-memory";

const realFetch = globalThis.fetch;
let mem: ReturnType<typeof memoryRepo>;
let crm: ReturnType<typeof fakeCrm>;

beforeEach(() => {
  process.env.BOT_TOKEN = "1:test";
  process.env.OWNER_ID = "500";
  process.env.GEMINI_API_KEY = "k";
  process.env.SEND_DELAY = "0";
  process.env.LINK_TIMEOUT = "60";
  mem = memoryRepo();
  crm = fakeCrm(["-100"]);
  setRepo(mem.repo);
  setCrm(crm.crm);
});
afterEach(() => {
  globalThis.fetch = realFetch;
  setRepo(null);
  setCrm(null);
});

const OWNER = { id: 500 };
const DM = { id: 500, type: "private" as const };
let uid = 1;
const msg = (text: string, chat: { id: number; type: "private" | "group" | "supergroup"; title?: string } = DM, from: { id: number; username?: string } = OWNER): TgUpdate => {
  const cmd = text.startsWith("/") ? text.split(" ")[0].length : 0;
  return { update_id: uid++, message: { message_id: 1, chat, from, text, ...(cmd ? { entities: [{ type: "bot_command", offset: 0, length: cmd }] } : {}) } };
};
const tap = (data: string): TgUpdate => ({ update_id: uid++, callback_query: { id: "q", from: OWNER, data, message: { message_id: 9, chat: DM } } });
const lastText = (calls: { m: string; b: Record<string, unknown> }[], m = "sendMessage") => String(calls.filter((c) => c.m === m).pop()?.b.text ?? "");

describe("bot: commands and helpers", () => {
  it("parses /start TOKEN, /start@Bot TOKEN and ignores other bots", () => {
    const m = (text: string, len: number) => ({ message_id: 1, chat: { id: -1, type: "group" as const }, text, entities: [{ type: "bot_command", offset: 0, length: len }] });
    assert.deepEqual(parseCommand(m("/start abc", 6), "FclBot"), { cmd: "start", args: ["abc"] });
    assert.deepEqual(parseCommand(m("/start@fclbot tok", 13), "FclBot"), { cmd: "start", args: ["tok"] });
    assert.equal(parseCommand(m("/start@OtherBot tok", 15), "FclBot"), null);
  });
  it("labels duplicate titles with the id tail and a style mark", () => {
    const rows = [
      { chatId: "-1001111", title: "Same", kind: "owner" as const, style: null, addedBy: null, addedAt: new Date() },
      { chatId: "-1002222", title: "Same", kind: "owner" as const, style: "s", addedBy: null, addedAt: new Date() },
    ];
    assert.equal(label(rows, rows[0]), "Same (1111)");
    assert.equal(label(rows, rows[1]), "Same (2222) 🎨");
  });
  it("one Gemini call gives one rewrite per chat, own style first", async () => {
    let body = "";
    globalThis.fetch = (async (_u: RequestInfo | URL, init?: RequestInit) => {
      body = String(init?.body);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '["one","two"]' }] } }] }));
    }) as typeof fetch;
    const r = await buildVariants("hello", ["pool style"], [{ chatId: "-1" }, { chatId: "-2", style: "own style" }]);
    assert.deepEqual(r, { variants: { "-1": "one", "-2": "two" }, failed: false });
    assert.match(body, /1\. pool style/);
    assert.match(body, /2\. own style/);
  });
  it("rewrite() fails with rewrite_failed when Gemini returns junk", async () => {
    fakeTelegram({ gemini: () => ({ candidates: [{ content: { parts: [{ text: "nope" }] } }] }) });
    await assert.rejects(() => rewrite("hi", "x"), (e: BotError) => e.code === "rewrite_failed" && e.transient);
  });
});

describe("bot: CRM sends", () => {
  it("posts only to CRM-linked chats, never twice for one request_id", async () => {
    const calls = fakeTelegram();
    await assert.rejects(() => sendToChat("-999", "x", "r0"), (e: BotError) => e.code === "unknown_group" && e.status === 404);
    const a = await sendToChat("-100", "x", "r1");
    const b = await sendToChat("-100", "x", "r1");
    assert.equal(b.message_id, a.message_id);
    assert.equal(b.duplicate, true);
    assert.equal(calls.filter((c) => c.m === "sendMessage").length, 1);
    await assert.rejects(() => sendToChat("-101", "x", "r1"), (e: BotError) => e.code === "request_id_reused");
    // a failed send is forgotten so the retry can post
    assert.equal(mem.sends.has("r0"), false);
  });
  it("owner groups can never be posted to by the CRM", async () => {
    fakeTelegram();
    await mem.repo.chats.put({ chatId: "-7", title: "Mine", kind: "owner" });
    await assert.rejects(() => sendToChat("-7", "x", "r9"), (e: BotError) => e.code === "unknown_group");
  });
  it("a kicked bot marks the chat disconnected in the CRM", async () => {
    fakeTelegram({ handle: (m) => (m === "sendMessage" ? { ok: false, error_code: 403, description: "Forbidden: bot was kicked" } : null) });
    await assert.rejects(() => sendToChat("-100", "x", "r2"), (e: BotError) => e.status === 403 && e.code === "bot_removed_or_blocked");
    assert.deepEqual(crm.events.pop(), ["removed", { id: "-100", reason: "bot_removed_or_blocked" }]);
  });
  it("follows a group that became a supergroup", async () => {
    let n = 0;
    fakeTelegram({
      handle: (m) =>
        m === "sendMessage" && n++ === 0
          ? { ok: false, error_code: 400, description: "Bad Request: group chat was upgraded", parameters: { migrate_to_chat_id: -100555 } }
          : null,
    });
    await sendToChat("-100", "x", "r3");
    assert.ok(crm.linked.has("-100555"));
    assert.equal(mem.sends.get("r3")?.chatId, "-100555");
  });
  it("a Telegram 5xx is retryable and not recorded as sent", async () => {
    fakeTelegram({ handle: (m) => (m === "sendMessage" ? { ok: false, error_code: 502, description: "Bad Gateway" } : null) });
    await assert.rejects(() => sendToChat("-100", "x", "r4"), (e: BotError) => e.transient);
    assert.equal(mem.sends.has("r4"), false);
  });
  it("leaving a chat the bot is already out of is fine", async () => {
    fakeTelegram({ handle: (m) => (m === "leaveChat" ? { ok: false, error_code: 400, description: "Bad Request: chat not found" } : null) });
    await leaveChat("-100");
  });
  it("inspectChat reports a channel admin with and without Post messages", async () => {
    fakeTelegram({
      handle: (m) => (m === "getChat" ? { ok: true, result: { id: -1001234, type: "channel", title: "Aman Trades", username: "AmanTrades" } } : null),
      member: () => ({ status: "administrator", can_post_messages: true }),
    });
    assert.deepEqual(await inspectChat("@amantrades"), { chatId: "-1001234", title: "Aman Trades", username: "amantrades", type: "channel", botStatus: "administrator", canPost: true });
    fakeTelegram({
      handle: (m) => (m === "getChat" ? { ok: true, result: { id: -1001, type: "channel", title: "X" } } : null),
      member: () => ({ status: "administrator", can_post_messages: false }),
    });
    assert.equal((await inspectChat("@x"))?.canPost, false);
    fakeTelegram({ handle: () => ({ ok: false, error_code: 400, description: "Bad Request: chat not found" }) });
    assert.equal(await inspectChat("@nope"), null);
  });
});

describe("bot: owner menu end to end", () => {
  it("draft → toggle → preview → send, each group its own rewrite; double tap posts once", async () => {
    const calls = fakeTelegram({ gemini: () => ({ candidates: [{ content: { parts: [{ text: '["v-one","v-two"]' }] } }] }) });
    await mem.repo.chats.put({ chatId: "-1", title: "Alpha", kind: "owner" });
    await mem.repo.chats.put({ chatId: "-2", title: "Beta", kind: "owner" });
    await processUpdate(msg("Nifty 22000 breakout"));
    assert.match(lastText(calls), /2\/2 selected/);
    await processUpdate(tap("t:-2"));
    assert.match(lastText(calls, "editMessageText"), /1\/2 selected/);
    await processUpdate(tap("t:-2"));
    await processUpdate(tap("pv"));
    assert.match(lastText(calls, "editMessageText"), /\[Alpha\]\nv-one\n\n\[Beta\]\nv-two/);
    await processUpdate(tap("go"));
    await processUpdate(tap("go"));
    const posts = calls.filter((c) => c.m === "sendMessage" && (c.b.chat_id === "-1" || c.b.chat_id === "-2"));
    assert.deepEqual(posts.map((p) => [p.b.chat_id, p.b.text]), [["-1", "v-one"], ["-2", "v-two"]]);
    assert.match(lastText(calls, "editMessageText"), /expired|already sent/);
  });
  it("per-group style, custom message, /status; strangers get nothing", async () => {
    const calls = fakeTelegram();
    await mem.repo.chats.put({ chatId: "-1", title: "Alpha", kind: "owner" });
    await processUpdate(tap("gs:-1"));
    await processUpdate(msg("Mumbai trader"));
    assert.equal(mem.chats.get("-1")?.style, "Mumbai trader");
    await processUpdate(tap("gm:-1"));
    await processUpdate(msg("exact text"));
    assert.ok(calls.some((c) => c.m === "sendMessage" && c.b.chat_id === "-1" && c.b.text === "exact text"));
    await processUpdate(msg("/status"));
    assert.match(lastText(calls), /Groups: 1\nGroups with their own style: 1/);
    const before = calls.length;
    await processUpdate(msg("hi", { id: 9, type: "private" }, { id: 9 }));
    await processUpdate(msg("/groups", { id: 9, type: "private" }, { id: 9 }));
    assert.equal(calls.length, before); // nothing is answered or posted for non-owners
  });
});

describe("bot: groups and channels", () => {
  it("owner-added group → owner list; stranger-added → pending, notice, left after the timeout", async () => {
    const calls = fakeTelegram();
    await processUpdate({ update_id: uid++, my_chat_member: { chat: { id: -3, type: "group", title: "Mine" }, from: OWNER, new_chat_member: { status: "member" } } });
    assert.equal(mem.chats.get("-3")?.kind, "owner");
    await processUpdate({ update_id: uid++, my_chat_member: { chat: { id: -4, type: "group", title: "Delta" }, from: { id: 7 }, new_chat_member: { status: "member" } } });
    assert.equal(mem.chats.get("-4")?.kind, "pending");
    assert.match(lastText(calls), /not connected to an account/);
    mem.chats.get("-4")!.addedAt = new Date(Date.now() - 120_000);
    assert.equal(await sweep(), 1);
    assert.ok(calls.some((c) => c.m === "leaveChat" && c.b.chat_id === "-4"));
    assert.equal(mem.chats.has("-4"), false);
  });
  it("/start TOKEN: only admins; the CRM's answer is shown", async () => {
    const calls = fakeTelegram({ member: (b) => ({ status: b.user_id === 7 ? "administrator" : "member" }) });
    const g = { id: -5, type: "supergroup" as const, title: "Gamma" };
    await processUpdate(msg("/start abcdefghijklmnop1234", g, { id: 8 }));
    assert.match(lastText(calls), /Only a group admin/);
    crm.onConnect(() => ({ ok: false, error: "not_a_channel", message: "That is a group. Please add the bot to your Telegram channel instead." }));
    await processUpdate(msg("/start abcdefghijklmnop1234", g, { id: 7 }));
    assert.match(lastText(calls), /add the bot to your Telegram channel/);
    crm.onConnect(() => ({ ok: true, partnerName: "Aman", message: "ok" }));
    await processUpdate(msg("/start abcdefghijklmnop1234", g, { id: 7, username: "aman" }));
    assert.match(lastText(calls), /Connected to Aman's account/);
    const last = crm.events.filter((e) => e[0] === "connect").pop()![1] as { token: string; chatType: string };
    assert.equal(last.token, "abcdefghijklmnop1234");
    assert.equal(last.chatType, "supergroup");
  });
  it("channel: admin with Post messages connects at once; losing rights or removal disconnects", async () => {
    fakeTelegram();
    const ch = { id: -1009, type: "channel" as const, title: "Aman Trades", username: "AmanTrades" };
    await processUpdate({ update_id: uid++, my_chat_member: { chat: ch, from: { id: 7, username: "aman" }, new_chat_member: { status: "administrator", can_post_messages: true } } });
    const c = crm.events.find((e) => e[0] === "connect")![1] as { chatType: string; username: string; addedBy: number };
    assert.deepEqual([c.chatType, c.username, c.addedBy], ["channel", "AmanTrades", 7]);
    await processUpdate({ update_id: uid++, my_chat_member: { chat: ch, from: { id: 7 }, new_chat_member: { status: "administrator", can_post_messages: false } } });
    assert.deepEqual(crm.events.pop(), ["removed", { id: "-1009", reason: "bot_removed_or_blocked" }]);
    await processUpdate({ update_id: uid++, my_chat_member: { chat: ch, from: { id: 7 }, new_chat_member: { status: "left" } } });
    assert.deepEqual(crm.events.pop(), ["removed", { id: "-1009", reason: "removed_from_group" }]);
  });
  it("group → supergroup migration moves owner groups and CRM chats", async () => {
    fakeTelegram();
    await mem.repo.chats.put({ chatId: "-1", title: "Alpha", kind: "owner" });
    await processUpdate({ update_id: uid++, message: { message_id: 1, chat: { id: -1, type: "group" }, migrate_to_chat_id: -1001 } });
    assert.equal(mem.chats.get("-1001")?.title, "Alpha");
    assert.ok(crm.events.some((e) => e[0] === "migrated"));
  });
});

describe("bot: /bot routes", () => {
  const post = (body: unknown, secret?: string) =>
    new Request("https://x.test/bot/webhook", { method: "POST", body: JSON.stringify(body), headers: secret ? { "x-telegram-bot-api-secret-token": secret } : {} });
  it("the webhook rejects calls without Telegram's secret", async () => {
    fakeTelegram();
    assert.equal((await handleBotRoute(post({ update_id: 1 }), ["webhook"])).status, 401);
    assert.equal((await handleBotRoute(post({ update_id: 1 }, "wrong"), ["webhook"])).status, 401);
  });
  it("the webhook answers at once and handles each update once", async () => {
    const calls = fakeTelegram();
    await mem.repo.chats.put({ chatId: "-1", title: "Alpha", kind: "owner" });
    const u = msg("/groups");
    const r1 = await handleBotRoute(post(u, webhookSecret()), ["webhook"]);
    const r2 = await handleBotRoute(post(u, webhookSecret()), ["webhook"]);
    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(calls.filter((c) => c.m === "sendMessage").length, 1);
  });
  it("cron needs the bearer secret; unknown paths 404", async () => {
    fakeTelegram();
    process.env.TELEGRAM_CRON_SECRET = "s3cret";
    assert.equal((await handleBotRoute(new Request("https://x.test/bot/cron"), ["cron"])).status, 401);
    const ok = await handleBotRoute(new Request("https://x.test/bot/cron", { headers: { authorization: "Bearer s3cret" } }), ["cron"]);
    assert.equal(ok.status, 200);
    assert.equal((await handleBotRoute(new Request("https://x.test/bot/nope"), ["nope"])).status, 404);
  });
});
