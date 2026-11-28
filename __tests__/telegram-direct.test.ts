import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { inspectChat } from "../lib/telegram/direct";
import { postToChat } from "../lib/telegram/post";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function mock(handler: (url: string, body: Record<string, unknown>) => { status?: number; json: unknown }) {
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    const r = handler(url, body);
    return new Response(JSON.stringify(r.json), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return calls;
}

describe("Site-side Telegram channel check", () => {
  it("reports a channel where the bot is an admin that can post", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    mock((url) => {
      if (url.endsWith("/getChat")) return { json: { ok: true, result: { id: -1001234, type: "channel", title: "Aman Trades", username: "AmanTrades" } } };
      if (url.endsWith("/getMe")) return { json: { ok: true, result: { id: 42 } } };
      if (url.endsWith("/getChatMember")) return { json: { ok: true, result: { status: "administrator", can_post_messages: true } } };
      return { status: 404, json: { ok: false } };
    });
    const info = await inspectChat("@amantrades");
    assert.deepEqual(info, { chatId: "-1001234", title: "Aman Trades", username: "amantrades", type: "channel", botStatus: "administrator", canPost: true });
  });

  it("returns null when the channel does not exist", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    mock(() => ({ status: 400, json: { ok: false, error_code: 400, description: "Bad Request: chat not found" } }));
    assert.equal(await inspectChat("@nope_nope"), null);
  });

  it("an admin without Post messages cannot post", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    mock((url) => {
      if (url.endsWith("/getChat")) return { json: { ok: true, result: { id: -1001, type: "channel", title: "X" } } };
      if (url.endsWith("/getMe")) return { json: { ok: true, result: { id: 42 } } };
      return { json: { ok: true, result: { status: "administrator", can_post_messages: false } } };
    });
    assert.equal((await inspectChat("@xchannel"))?.canPost, false);
  });
});

describe("Posting falls back to Telegram when the bot service does not know the channel", () => {
  it("uses sendMessage after the bot service answers unknown_group", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    process.env.BOT_API_URL = "https://bot.test";
    process.env.BOT_API_KEY = "k";
    const calls = mock((url) => {
      if (url.startsWith("https://bot.test/send")) return { status: 404, json: { ok: false, error: "unknown_group" } };
      if (url.endsWith("/sendMessage")) return { json: { ok: true, result: { message_id: 77 } } };
      return { status: 500, json: { ok: false } };
    });
    const r = await postToChat("-1001234", "hello", "d1");
    assert.equal(r.message_id, 77);
    assert.equal(calls.length, 2);
  });

  it("does not fall back on a timeout from the bot service (it may still post)", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    process.env.BOT_API_URL = "https://bot.test";
    process.env.BOT_API_KEY = "k";
    mock(() => ({ status: 503, json: { ok: false, error: "busy" } }));
    await assert.rejects(() => postToChat("-1001234", "hello", "d2"));
  });
});
