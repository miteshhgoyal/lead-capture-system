import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import mongoose, { Types } from "mongoose";

// A throwaway database on this machine; never the one in .env. Skipped when no local MongoDB runs.
const DB = `fcl_hub_test_${process.pid}`;
Object.assign(process.env, { MONGODB_URI: `mongodb://127.0.0.1:27017/${DB}`, REDIS_URL: "off", APP_ENCRYPTION_KEY: "ab".repeat(32), BOT_TOKEN: "111:platform-token-for-tests-aaaaaaaaaaaa", NEXT_PUBLIC_SITE_URL: "https://site.test" });
let up = false;
const dbTest = (name: string, fn: () => Promise<void>) => test(name, async (t) => (up ? fn() : t.skip("no local MongoDB")));

import { dbConnect } from "@/lib/db";
import { getScope } from "@/lib/admin-scope";
import { AdminUser } from "@/lib/models/AdminUser";
import { Partner } from "@/lib/models/Partner";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { ManagedBot, MessageRecipient, TelegramMessage, TelegramSubscriber } from "@/lib/models/Messaging";
import { ChannelDay, ChannelMember, ChannelPost, TelegramSession } from "@/lib/models/ChannelStats";
import { MediaFile, MediaPart } from "@/lib/models/MediaFile";
import { LinkClick } from "@/lib/models/Tracking";
import { seal } from "@/lib/secret-box";
import * as M from "@/lib/telegram/messages";
import * as I from "@/lib/insights";
import { recordUpdate } from "@/lib/telegram/events";
import { setSourceOpener } from "@/lib/telegram/mtproto";
import { syncSession } from "@/lib/telegram/stats-sync";
import { ensureLink, followLink, sourceOfLead } from "@/lib/tracking";
import { checkBynixUrl, resolveBynix } from "@/lib/bynix-links";
import * as T from "@/lib/app-time";
import { csvCell } from "@/lib/tables";
import { mediaProblem } from "@/lib/telegram/media-rules";
import { matchesType } from "@/lib/telegram/media";
import { MIN_PARTS, qualityScore } from "@/lib/quality";

const id = () => new Types.ObjectId();
const none = { subadmin: "", partner: "", channel: "", source: "" };
type Call = { token: string; method: string; chat: string; body: FormData | Record<string, unknown> };
let calls: Call[] = [];
let answer: (c: Call) => [number, object] | null = () => null;
const realFetch = globalThis.fetch;
const w = {} as Record<"A" | "A1" | "B" | "pA" | "pA1" | "pB" | "pAdmin" | "pSelf" | "botA" | "botB" | "chA" | "chB", Types.ObjectId>;
const as = (who: "A" | "A1" | "B") => getScope({ email: who, id: String(w[who]), role: "subadmin" });
const admin = () => getScope({ email: "root", id: "admin", role: "superadmin" });
const aud = (groups: unknown[], more = {}) => ({ groups: groups.map(String), partnerIds: [] as string[], users: true, channels: true, ...more });
const send = async (s: Awaited<ReturnType<typeof admin>>, by: Types.ObjectId | null, audience: ReturnType<typeof aud>, more = {}) => {
  const expected = (await M.resolveAudience(s, audience)).length;
  return M.createMessage(s, { ownerAdminId: by, email: "x" }, { text: "Hi {name}", audience, scheduledAt: new Date(), requestId: String(id()), expected, ...more });
};
const statuses = async (mid: string) => Object.fromEntries((await MessageRecipient.find({ messageId: mid }).lean()).map((r) => [r.chatId, r.status]));

before(async () => {
  up = await mongoose.createConnection(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 1500 }).asPromise().then((c) => c.close().then(() => true), () => false);
  if (!up) return;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const m = /api\.telegram\.org\/bot([^/]+)\/(\w+)/.exec(String(url));
    if (!m) throw new Error(`unexpected request to ${url}`);
    const body = init?.body instanceof FormData ? init.body : (JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
    const call: Call = { token: m[1], method: m[2], chat: String(body instanceof FormData ? body.get("chat_id") : body.chat_id), body };
    calls.push(call);
    const custom = answer(call);
    if (custom) return Response.json(custom[1], { status: custom[0] });
    const media = { message_id: 7, photo: [{ file_id: "small" }, { file_id: "big" }] };
    return Response.json({ ok: true, result: m[2] === "sendMediaGroup" ? [media, { message_id: 8, video: { file_id: "vid" } }] : m[2] === "sendMessage" ? { message_id: 5 } : media });
  }) as typeof fetch;
  await dbConnect();
  for (const k of ["A", "A1", "B", "pA", "pA1", "pB", "pAdmin", "pSelf", "botA", "botB", "chA", "chB"] as const) w[k] = id();
  // A is the parent of A1; B is a stranger to both.
  await AdminUser.collection.insertMany([["A", null], ["A1", w.A], ["B", null]].map(([k, parent]) => ({ _id: w[k as "A"], name: k, email: `${k}@t.test`, role: "subadmin", isActive: true, createdById: parent })) as never);
  await Partner.collection.insertMany(([["pA", "A"], ["pA1", "A1"], ["pB", "B"], ["pAdmin", null], ["pSelf", null]] as const).map(([k, o]) => ({ _id: w[k], name: k, slug: k.toLowerCase(), email: `${k}@p.test`, isActive: true, createdAt: new Date(), createdByAdminId: o ? w[o] : null, createdBy: k === "pSelf" ? "self-signup" : "admin" })) as never);
  await ManagedBot.collection.insertMany((["A", "B"] as const).map((k) => ({ _id: w[`bot${k}`], ownerAdminId: w[k], botUserId: k, username: `bot${k}`, name: k, tokenEnc: seal(`22${k === "A" ? 1 : 2}:token-${k}`), webhookSecret: "s", active: true, webhookOk: true })) as never);
  const sub = (u: string, bot: unknown, partner: unknown, owner: unknown, more = {}) => ({ telegramUserId: u, botKey: String(bot), partnerId: partner, ownerAdminId: owner, firstName: `U${u}`, status: "active", startedAt: new Date(), ...more });
  await TelegramSubscriber.collection.insertMany([
    sub("1", w.botA, w.pA, w.A), sub("1", "platform", w.pA, w.A), sub("2", w.botA, w.pA1, w.A1), sub("3", w.botA, w.pA, w.A, { status: "blocked" }), sub("4", w.botB, w.pB, w.B), sub("5", "platform", w.pSelf, null), sub("6", w.botA, null, w.A),
  ] as never);
  const ch = (k: "chA" | "chB", o: "A" | "B") => ({ _id: w[k], chatId: `-100${k}`, title: k, chatType: "channel", active: true, partnerId: w[`p${o}`], platformBot: false, managedBotId: w[`bot${o}`], joinsTrackedSince: new Date(Date.now() - 40 * 86_400_000), connectedAt: new Date() });
  await TelegramGroup.collection.insertMany([ch("chA", "A"), ch("chB", "B")] as never);
});
beforeEach(() => { calls = []; answer = () => null; });
after(async () => {
  globalThis.fetch = realFetch;
  if (!up) return;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

dbTest("a sub-admin sees themselves and everyone below, nobody else", async () => {
  const seen = async (s: Awaited<ReturnType<typeof admin>>, f = none) => (await I.selectScope(s, f)).partners.map((p) => p.name).sort();
  assert.deepEqual(await seen(await as("A")), ["pA", "pA1"]);
  assert.deepEqual(await seen(await as("A1")), ["pA1"]);
  assert.deepEqual(await seen(await as("B")), ["pB"]);
  assert.equal((await seen(await admin())).length, 5);
  assert.deepEqual(await seen(await as("A"), { ...none, partner: String(w.pB) }), []);
  assert.deepEqual(await seen(await as("A"), { ...none, subadmin: String(w.B) }), []);
  assert.deepEqual((await I.selectScope(await as("A"), { ...none, channel: String(w.chB) })).channels, []);
  assert.deepEqual(await seen(await admin(), { ...none, source: "self" }), ["pSelf"]);
});

dbTest("nobody can message outside their scope", async () => {
  const [a, a1] = [await as("A"), await as("A1")];
  for (const g of [w.B, "admin", "self", id()]) await assert.rejects(M.resolveAudience(a, aud([g])), M.AudienceError);
  await assert.rejects(M.resolveAudience(a1, aud([w.A])), M.AudienceError);
  await assert.rejects(M.resolveAudience(a, aud([w.A], { partnerIds: [String(w.pB)] })), M.AudienceError);
  const list = await M.resolveAudience(a, aud([w.A, w.A1]));
  assert.deepEqual(list.map((r) => r.chatId).sort(), ["-100chA", "1", "2", "6"]);
  assert.ok(list.every((r) => r.botKey === String(w.botA)), "only their own bot");
  // A1 has no bot of their own and may not use the parent's.
  assert.deepEqual(await M.resolveAudience(a1, aud([w.A1])), []);
});

dbTest("admin audience: per group, one message per person, blocked people left out", async () => {
  const s = await admin();
  assert.deepEqual((await M.resolveAudience(s, aud(["self"]))).map((r) => r.chatId), ["5"]);
  const all = await M.resolveAudience(s, aud([w.A, w.A1, w.B, "admin", "self"]));
  assert.equal(all.filter((r) => r.chatId === "1").length, 1);
  assert.ok(!all.some((r) => r.chatId === "3"));
  assert.deepEqual((await M.resolveAudience(s, aud([w.A], { partnerIds: [String(w.pA)], channels: false }))).map((r) => r.chatId), ["1"]);
});

dbTest("sending: confirmed number, blocked user, rate limit, lost answer, no double send", async () => {
  const a = await as("A");
  const audience = aud([w.A, w.A1]);
  const wrong = await M.createMessage(a, { ownerAdminId: w.A, email: "x" }, { text: "x", audience, scheduledAt: new Date(), requestId: "r1-abcdef", expected: 99 });
  assert.equal(!wrong.ok && wrong.status, 409);

  let limited = 0;
  answer = (c) => {
    if (c.chat === "2") return [403, { ok: false, error_code: 403, description: "Forbidden: bot was blocked by the user" }];
    if (c.chat === "6" && !limited++) return [429, { ok: false, error_code: 429, description: "Too Many Requests", parameters: { retry_after: 1 } }];
    if (c.chat === "-100chA") throw new TypeError("socket closed");
    return null;
  };
  const r = await send(a, w.A, audience, { requestId: "same-request" });
  assert.ok(r.ok);
  const again = await send(a, w.A, audience, { requestId: "same-request" });
  assert.equal(again.ok && again.id, r.id, "the same request makes one message");
  await Promise.all([M.runDueMessages({ budgetMs: 12_000 }), M.runDueMessages({ budgetMs: 12_000 })]);
  assert.deepEqual(await statuses(r.id), { "1": "sent", "2": "blocked", "6": "sent", "-100chA": "unconfirmed" });
  assert.equal(calls.filter((c) => c.chat === "1").length, 1);
  assert.equal(calls.filter((c) => c.chat === "-100chA").length, 1, "an unconfirmed message is not sent twice");
  assert.ok(calls.every((c) => c.token.endsWith("token-A")));
  assert.equal((await TelegramMessage.findById(r.id).lean())?.status, "partial");
  assert.equal((await TelegramSubscriber.findOne({ telegramUserId: "2" }).lean())?.status, "blocked");
  await TelegramSubscriber.updateOne({ telegramUserId: "2" }, { $set: { status: "active" } });
});

dbTest("a scheduled message is checked again when it goes out, and can be cancelled", async () => {
  const a = await as("A");
  const r = await send(a, w.A, aud([w.A1]), { scheduledAt: new Date(Date.now() + 3600_000) });
  assert.ok(r.ok);
  await M.runDueMessages({ budgetMs: 2000 });
  assert.equal(calls.length, 0, "not before its time");
  // A1 moves to another part of the tree before the message is due.
  await AdminUser.updateOne({ _id: w.A1 }, { $set: { createdById: w.B } });
  await TelegramMessage.updateOne({ _id: r.id }, { $set: { scheduledAt: new Date() } });
  await M.runDueMessages({ budgetMs: 2000 });
  assert.equal(calls.length, 0);
  assert.equal((await TelegramMessage.findById(r.id).lean())?.status, "failed");
  await AdminUser.updateOne({ _id: w.A1 }, { $set: { createdById: w.A } });

  const c = await send(a, w.A, aud([w.A]), { scheduledAt: new Date(Date.now() + 3600_000) });
  assert.ok(c.ok && (await M.cancelMessage(c.id)));
  await TelegramMessage.updateOne({ _id: c.id }, { $set: { scheduledAt: new Date() } });
  await M.runDueMessages({ budgetMs: 2000 });
  assert.equal(calls.length, 0);
});

dbTest("photos and videos: uploaded once, reused for everyone, only the owner's files", async () => {
  const file = async (owner: Types.ObjectId, mime: string, kind: "photo" | "video") => {
    const f = await MediaFile.create({ ownerAdminId: owner, name: "f", mime, kind, size: 4, parts: 1, ready: true, expiresAt: new Date(Date.now() + 86_400_000) });
    await MediaPart.create({ fileId: f._id, n: 0, data: Buffer.from("data"), expiresAt: f.expiresAt });
    return String(f._id);
  };
  const a = await as("A");
  const photo = await file(w.A, "image/png", "photo");
  const r = await send(a, w.A, aud([w.A]), { media: [photo] });
  assert.ok(r.ok);
  await M.runDueMessages({ budgetMs: 5000 });
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => c.method === "sendPhoto"));
  const photos = calls.map((c) => (c.body as FormData).get("photo"));
  assert.equal(photos.filter((p) => p === "attach://file0").length, 1);
  assert.equal(photos.filter((p) => p === "big").length, 2);
  assert.ok((calls.find((c) => c.chat === "1")!.body as FormData).get("caption") === "Hi U1");
  assert.ok((await MediaFile.findById(photo).lean())!.expiresAt.getTime() > Date.now() + 50 * 86_400_000);

  calls = [];
  const group = await send(a, w.A, aud([w.A], { users: false }), { media: [photo, await file(w.A, "video/mp4", "video")], text: "" });
  assert.ok(group.ok);
  await M.runDueMessages({ budgetMs: 5000 });
  assert.deepEqual(calls.map((c) => c.method), ["sendMediaGroup"]);
  const stolen = await send(a, w.A, aud([w.A]), { media: [await file(w.B, "image/png", "photo")] });
  assert.equal(!stolen.ok && stolen.status, 400);
});

test("file rules", () => {
  assert.equal(mediaProblem([{ type: "image/png", size: 5 }, { type: "video/mp4", size: 5 }]), null);
  assert.ok(mediaProblem([{ type: "image/svg+xml", size: 5 }]));
  assert.ok(mediaProblem([{ type: "image/png", size: 11 * 1024 ** 2 }]));
  assert.ok(mediaProblem([{ type: "video/mp4", size: 60 * 1024 ** 2 }]));
  assert.ok(mediaProblem(Array.from({ length: 11 }, () => ({ type: "image/png", size: 5 }))));
  assert.equal(matchesType(Buffer.from("<html><script>"), "image/png"), false);
  assert.equal(matchesType(Buffer.from("\0\0\0\x18ftypmp42"), "video/mp4"), true);
});

dbTest("a bot start is stored under its owner", async () => {
  const base = { chat: { id: 77, type: "private" }, from: { id: 77, is_bot: false, first_name: "Z" }, date: 1, message_id: 1 };
  await recordUpdate(String(w.botA), w.A, { update_id: 1, message: { ...base, text: "/start" } } as never);
  assert.equal(String((await TelegramSubscriber.findOne({ telegramUserId: "77" }).lean())?.ownerAdminId), String(w.A));
  await TelegramSubscriber.deleteOne({ telegramUserId: "77" });
});

dbTest("channel numbers: real values, and null when Telegram gave nothing", async () => {
  const [today, old] = [T.dayOf(Date.now()), T.addDays(T.dayOf(Date.now()), -10)];
  await ChannelDay.create([{ channelId: w.chA, day: old, followers: 100 }, { channelId: w.chA, day: today, followers: 130 }]);
  const ago = (d: number) => new Date(Date.now() - d * 86_400_000);
  await ChannelMember.create([
    { channelId: w.chA, telegramUserId: "a", joinedAt: ago(9), leftAt: null }, { channelId: w.chA, telegramUserId: "b", joinedAt: ago(9), leftAt: ago(7) }, { channelId: w.chA, telegramUserId: "c", joinedAt: ago(1.2), leftAt: null },
  ]);
  await ChannelPost.create([{ channelId: w.chA, messageId: 900, postedAt: ago(2), text: "p", views: 50, reactions: 4, forwards: 1 }, { channelId: w.chA, messageId: 901, postedAt: ago(1), text: "q" }]);
  const { range, previous } = T.parseRange(new URLSearchParams("range=30d"));
  const s = await as("A");
  const [r] = await I.channelReports(s, await I.selectScope(s, { ...none, channel: String(w.chA) }), range, previous);
  assert.equal(r.followers, 130);
  assert.equal(r.growth, 30);
  assert.equal(r.growthSince, old);
  assert.equal(r.joins, 3);
  assert.equal(r.leaves, 1);
  assert.deepEqual(r.retention.d7, { joined: 2, stayed: 1, percent: 50 });
  assert.deepEqual(r.retention.d30, { joined: 0, stayed: 0, percent: null });
  assert.equal(r.views, 50);
  assert.equal(r.engagementRate, 10);
  assert.equal(r.avgViews, 50, "posts without views do not pull the average down");
  const b = await as("B");
  const [empty] = await I.channelReports(b, await I.selectScope(b, none), range, previous);
  assert.deepEqual([empty.followers, empty.growth, empty.views, empty.engagementRate, empty.quality.score], [null, null, null, null, null]);
});

dbTest("views sync only touches channels in the session owner's scope", async () => {
  const read: string[] = [];
  setSourceOpener(async () => ({
    adminChannels: async () => new Set(["-100chA", "-100chB"]),
    read: async (c: string) => { read.push(c); return { followers: 131, days: null, posts: [{ messageId: 900, postedAt: new Date(), text: "p", views: 60, forwards: 2, reactions: null, reactionList: [] }] }; },
    close: async () => undefined,
  }));
  const s = await TelegramSession.create({ ownerAdminId: w.A, sessionEnc: seal("x"), status: "active", phoneHint: "", name: "" });
  assert.equal((await syncSession(String(s._id), { minGapMs: 60_000, budgetMs: 5000 })).ok, true);
  assert.equal((await syncSession(String(s._id), { minGapMs: 60_000, budgetMs: 5000 })).ok, false, "not twice in a row");
  setSourceOpener(null);
  assert.deepEqual(read, ["-100chA"]);
  assert.equal((await ChannelPost.findOne({ messageId: 900 }).lean())?.views, 60);
});

dbTest("tokens and sessions are encrypted and never selected by default", async () => {
  const bot = await ManagedBot.findById(w.botA).lean();
  assert.ok(bot && !("tokenEnc" in bot) && !("webhookSecret" in bot));
  const raw = await ManagedBot.collection.findOne({ _id: w.botA });
  assert.ok(!String(raw!.tokenEnc).includes("token-A"));
  const s = await TelegramSession.findOne().lean();
  assert.ok(s && !("sessionEnc" in s) && !("pendingEnc" in s));
});

dbTest("tracking link: click counted, registration traced to its channel", async () => {
  const l = await ensureLink({ kind: "page", partnerId: w.pA, channelId: w.chA });
  assert.equal(String((await ensureLink({ kind: "page", partnerId: w.pA, channelId: w.chA }))._id), String(l._id), "made once");
  const to = await followLink(l.code, { ip: "1.1.1.1", ua: "Mozilla/5.0", day: "2026-01-01" });
  assert.ok(to?.includes(`src=${l.code}`));
  await followLink(l.code, { ip: "1.1.1.1", ua: "Googlebot", day: "2026-01-01" });
  assert.equal(await LinkClick.countDocuments({ linkId: l._id }), 1, "crawlers do not count");
  assert.equal(String((await sourceOfLead(new URL(to!, "https://site.test").href, w.pA))?.channelId), String(w.chA));
  assert.equal(await sourceOfLead(new URL(to!, "https://site.test").href, w.pB), null, "not for another partner");
});

test("Bynix link: own, else parent's, else admin's; override wins; only Bynix domains", () => {
  const n = (nid: string, parentId: string | null, link = {}) => ({ id: nid, name: nid, parentId, isActive: true, link }) as never;
  const adminUrl = "https://bynix.test/r/admin";
  const nodes = [n("p", null, { url: "https://bynix.test/r/p" }), n("c", "p"), n("o", "p", { url: "https://bynix.test/r/o", overrideUrl: "https://bynix.test/r/x" }), n("z", null)];
  assert.equal(resolveBynix("c", nodes, adminUrl)?.owner, "p");
  assert.equal(resolveBynix("o", nodes, adminUrl)?.url, "https://bynix.test/r/x");
  assert.equal(resolveBynix("z", nodes, adminUrl)?.owner, "admin");
  assert.equal(resolveBynix(null, nodes, ""), null);
  const ok = (u: string) => checkBynixUrl(u, ["bynix.test"]).ok;
  assert.deepEqual(["https://bynix.test/a", "https://app.bynix.test/a", "https://evilbynix.test/a", "https://bynix.test.evil.com/", "javascript:alert(1)", "https://bynix.test@evil.com/", "http://bynix.test/a"].map(ok), [true, true, false, false, false, false, false]);
});

test("date ranges follow IST", () => {
  const now = new Date("2026-03-01T20:00:00Z"); // 2 March, 01:30 in India
  const { range, previous } = T.parseRange(new URLSearchParams("range=today"), now);
  assert.equal(range.from, "2026-03-02");
  assert.equal(range.start.toISOString(), "2026-03-01T18:30:00.000Z");
  assert.equal(previous.to, "2026-03-01");
  assert.equal(T.parseRange(new URLSearchParams("range=month"), now).range.days, 2);
  assert.equal(T.parseRange(new URLSearchParams("range=custom&from=2026-02-05&to=2026-02-01"), now).range.from, "2026-02-01");
});

test("CSV cells can't run formulas; the score needs enough data", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell(-5), "-5");
  assert.equal(csvCell(null), "");
  const nul = { retention7: null, viewRate: null, reactionRate: null, clickRate: null, signupRate: null };
  assert.equal(qualityScore({ ...nul, retention7: 100, viewRate: 50 }).score, null);
  const q = qualityScore({ ...nul, retention7: 50, viewRate: 50, reactionRate: 5 });
  assert.equal(q.used, MIN_PARTS);
  assert.equal(q.score, Math.round(((15 + 25 + 15) / 70) * 100));
});
