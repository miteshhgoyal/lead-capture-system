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
import { LinkClick, TrackingLink as TrackingLinkModel } from "@/lib/models/Tracking";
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
import { processUpdate } from "@/bot/dispatch";
import { ConnectToken } from "@/lib/models/ConnectToken";
import { migrateChannelBots, processManagedUpdate } from "@/lib/telegram/bots";
import { checkTeamChannel } from "@/lib/telegram/detect";
import { approveDelivery, createBroadcast, generateBroadcast } from "@/lib/telegram/deliveries";
import { deletePosts } from "@/lib/telegram/delete-posts";
import { checkMedia, serveMedia } from "@/lib/telegram/broadcast-media";
import { Broadcast } from "@/lib/models/Broadcast";
import { Delivery } from "@/lib/models/Delivery";
import { canAccessPartner, ownerFilter, ownerIdFor, partnerScope } from "@/lib/admin-scope";
import { homeFor, subadminMayAccess, traderMayAccess } from "@/lib/admin-token";
import { disconnectTelegramGroup } from "@/lib/telegram/disconnect";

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
  assert.ok(list.every((r) => r.botKey === String(w.botA) || (r.botKey === "platform" && r.chatId === "1")), "the company bot or their own");
  // The parent's own bot stays the parent's; people of the company bot are reached by whoever they belong to.
  assert.deepEqual(await M.resolveAudience(a1, aud([w.A1])), []);
  await TelegramSubscriber.create({ telegramUserId: "8", botKey: "platform", partnerId: w.pA1, status: "active" });
  assert.deepEqual((await M.resolveAudience(a1, aud([w.A1]))).map((r) => [r.chatId, r.botKey]), [["8", "platform"]]);
  assert.ok(!(await M.resolveAudience(await as("B"), aud([w.B]))).some((r) => r.chatId === "8"));
  await TelegramSubscriber.deleteOne({ telegramUserId: "8" });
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
  assert.ok(calls.every((c) => c.token.endsWith("token-A") || c.chat === "1"));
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
  // Uploaded once per bot (own bot and company bot), then reused.
  assert.equal(photos.filter((p) => p === "attach://file0").length, 2);
  assert.equal(photos.filter((p) => p === "big").length, 1);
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

// ---------------------------------------------------------------- one bot per channel
let upd = 5000;
const COMPANY = "platform-token-for-tests-aaaaaaaaaaaa";
const request = async (owner: Types.ObjectId | null, more = {}) => ConnectToken.create({ token: String(id()), kind: "team", ownerAdminId: owner, expiresAt: new Date(Date.now() + 60_000), ...more });
const press = (token: string, user: number) => processUpdate({ update_id: upd++, message: { message_id: 1, date: 1, chat: { id: user, type: "private" }, from: { id: user, first_name: "P" }, text: `/start connect_${token}`, entities: [{ type: "bot_command", offset: 0, length: 6 }] } } as never);
const added = (chat: number, by: number, status = "administrator") => ({ update_id: upd++, my_chat_member: { chat: { id: chat, type: "channel", title: `C${chat}` }, from: { id: by }, date: 1, new_chat_member: { status, can_post_messages: true } } }) as never;
const channel = (chat: number) => TelegramGroup.findOne({ chatId: String(chat) }).lean();
const me = (c: Call): [number, object] | null => (c.method === "getMe" ? [200, { ok: true, result: { id: 42, username: "CompanyBot" } }] : null);
const join = (chat: number, user: number, more = {}) => ({ update_id: upd++, chat_member: { chat: { id: chat, type: "channel" }, from: { id: user }, date: 1_790_000_000, old_chat_member: { status: "left", user: { id: user } }, new_chat_member: { status: "member", user: { id: user } }, ...more } }) as never;

dbTest("connecting: Start proves the owner, one owner per channel, a stranger is never matched", async () => {
  answer = me;
  const a = await request(w.A);
  const b = await request(w.B);
  await processUpdate(added(-501, 9999));
  assert.equal(await channel(-501), null, "nobody pressed Start: open requests are not guessed");

  await press(a.token, 901);
  assert.ok(calls.some((c) => c.method === "sendMessage" && JSON.stringify(c.body).includes("startchannel")));
  await press(a.token, 902);
  assert.equal((await ConnectToken.findById(a._id).lean())?.telegramUserId, "901", "the link can't be taken over");
  assert.equal(await TelegramSubscriber.countDocuments({ telegramUserId: "901" }), 0, "connecting is not subscribing");
  await press(b.token, 903);
  await processUpdate(added(-501, 901));
  const g = await channel(-501);
  assert.deepEqual([String(g?.ownerAdminId), g?.partnerId, g?.platformBot, g?.managedBotId, g?.active], [String(w.A), null, true, null, true]);

  await processUpdate(added(-501, 903));
  assert.equal(String((await channel(-501))?.ownerAdminId), String(w.A), "B can't claim it");
  assert.equal((await ConnectToken.findById(b._id).lean())?.error, "taken");
  assert.deepEqual((await I.selectScope(await as("B"), none)).channels.map((c) => c.chatId), ["-100chB"]);
  assert.ok((await I.selectScope(await as("A"), none)).channels.some((c) => c.chatId === "-501"));
  assert.ok((await M.resolveAudience(await as("A"), aud([w.A]))).some((r) => r.chatId === "-501" && r.botKey === "platform"));
  assert.ok(!(await M.resolveAudience(await as("B"), aud([w.B]))).some((r) => r.chatId === "-501"));

  // A partner whose page links to the channel does not own it.
  await Partner.updateOne({ _id: w.pB }, { $set: { telegramLink: "https://t.me/somechannel" } });
  const other = added(-502, 9998) as { my_chat_member: { chat: { username?: string } } };
  other.my_chat_member.chat.username = "somechannel";
  await processUpdate(other as never);
  assert.equal(await channel(-502), null);
});

dbTest("two people claiming one channel at once: one wins", async () => {
  answer = me;
  const [a, b] = [await request(w.A, { telegramUserId: "911", boundAt: new Date() }), await request(w.B, { telegramUserId: "912", boundAt: new Date() })];
  await Promise.all([processUpdate(added(-510, 911)), processUpdate(added(-510, 912))]);
  assert.equal(await TelegramGroup.countDocuments({ chatId: "-510" }), 1);
  assert.equal(await ConnectToken.countDocuments({ _id: { $in: [a._id, b._id] }, groupId: { $ne: null } }), 1);
});

dbTest("checking by @username needs a Telegram account that is an admin there", async () => {
  let status = "member";
  answer = (c) => me(c) ?? (c.method === "getChat" ? [200, { ok: true, result: { id: -520, type: "channel", title: "Pub", username: "pubchan" } }] : c.method === "getChatMember" ? [200, { ok: true, result: (c.body as { user_id: number }).user_id === 42 ? { status: "administrator", can_post_messages: true } : { status } }] : null);
  assert.equal((await checkTeamChannel(await request(w.A), "@pubchan")).ok, false, "not started");
  const s = await request(w.A, { telegramUserId: "921", boundAt: new Date() });
  assert.equal((await checkTeamChannel(s, "@pubchan")).ok, false, "not an admin");
  assert.equal(await channel(-520), null);
  status = "creator";
  assert.equal((await checkTeamChannel(s, "pubchan")).ok, true);
  assert.equal(String((await channel(-520))?.ownerAdminId), String(w.A));
});

dbTest("a channel never has two bots", async () => {
  answer = me;
  // Own bot into a company-bot channel: it leaves again.
  const bot = await ManagedBot.findById(w.botA).lean();
  await processManagedUpdate(bot as never, added(-501, 901));
  assert.deepEqual([(await channel(-501))?.platformBot, (await channel(-501))?.managedBotId], [true, null]);
  assert.ok(calls.some((c) => c.method === "leaveChat" && c.chat === "-501" && c.token.endsWith("token-A")));
  assert.ok((await ManagedBot.findById(w.botA).lean())?.lastError);
  // Company bot into an own-bot channel: it leaves, the connected bot stays.
  await processManagedUpdate(bot as never, added(-530, 901));
  assert.deepEqual([(await channel(-530))?.platformBot, String((await channel(-530))?.managedBotId)], [false, String(w.botA)]);
  await request(w.A, { telegramUserId: "901", boundAt: new Date() });
  await processUpdate(added(-530, 901));
  assert.ok(calls.some((c) => c.method === "leaveChat" && c.chat === "-530" && c.token.endsWith(COMPANY)));
  await processUpdate(added(-530, 901, "left"));
  assert.deepEqual([(await channel(-530))?.active, (await channel(-530))?.platformBot], [true, false]);
});

dbTest("joins, posts and reactions count once, from the channel's bot only", async () => {
  const g = (await channel(-501))!;
  const link = await ensureLink({ kind: "invite", partnerId: w.pA, channelId: g._id });
  await TrackingLinkModel.updateOne({ _id: link._id }, { $set: { inviteUrl: "https://t.me/+abc" } });
  const j = join(-501, 71, { invite_link: { invite_link: "https://t.me/+abc" } });
  await recordUpdate(String(w.botA), w.A, j);
  assert.equal(await ChannelMember.countDocuments({ channelId: g._id }), 0, "another bot is not listened to");
  await recordUpdate("platform", null, j);
  await recordUpdate("platform", null, j);
  const rows = await ChannelMember.find({ channelId: g._id }).lean();
  assert.deepEqual(rows.map((r) => String(r.linkId)), [String(link._id)]);
  const post = { update_id: upd++, channel_post: { message_id: 5, date: 1_790_000_000, chat: { id: -501, type: "channel" }, text: "hello" } } as never;
  await recordUpdate("platform", null, post);
  await recordUpdate("platform", null, post);
  const react = (n: number) => ({ update_id: upd++, message_reaction_count: { chat: { id: -501, type: "channel" }, message_id: 5, date: 1, reactions: [{ type: { type: "emoji", emoji: "🔥" }, total_count: n }] } }) as never;
  await recordUpdate(String(w.botA), w.A, react(99));
  await recordUpdate("platform", null, react(3));
  assert.deepEqual((await ChannelPost.find({ channelId: g._id }).lean()).map((p) => p.reactions), [3]);
  const start = await ensureLink({ kind: "bot", partnerId: w.pA1, botKey: "platform" });
  await recordUpdate("platform", null, { update_id: upd++, message: { chat: { id: 78, type: "private" }, from: { id: 78, first_name: "S" }, date: 1, message_id: 1, text: `/start ${start.code}` } } as never);
  assert.ok((await M.resolveAudience(await as("A1"), aud([w.A1]))).some((r) => r.chatId === "78"), "a bot-start link brings the person to their sub-admin");
  await TelegramSubscriber.deleteOne({ telegramUserId: "78" });
});

dbTest("a released channel starts fresh for its new owner; the old numbers stay with the old one", async () => {
  answer = me;
  const old = (await channel(-501))!;
  const s = await request(w.B, { telegramUserId: "903", boundAt: new Date() });
  assert.equal((await disconnectTelegramGroup(String(old._id), "disconnected_by_admin")).ok, true);
  await processUpdate(added(-501, 903));
  const now = (await channel(-501))!;
  assert.equal(String(now.ownerAdminId), String(w.B));
  assert.notEqual(String(now._id), String(old._id));
  assert.equal(await ChannelMember.countDocuments({ channelId: now._id }), 0);
  assert.equal(await ChannelMember.countDocuments({ channelId: old._id }), 1);
  assert.equal(String((await ConnectToken.findById(s._id).lean())?.groupId), String(now._id));
});

dbTest("migration: the company bot stays, nothing else changes, safe to repeat", async () => {
  const both = { _id: id(), chatId: "-540", title: "Both", chatType: "channel", active: true, partnerId: w.pA, platformBot: true, managedBotId: w.botA, connectedAt: new Date(1000), sentCount: 9 };
  await TelegramGroup.collection.insertOne(both as never);
  const before = await TelegramGroup.find({ chatId: { $ne: "-540" } }).lean();
  assert.equal(await migrateChannelBots(), 1);
  assert.equal(await migrateChannelBots(), 0);
  assert.deepEqual(await TelegramGroup.collection.findOne({ _id: both._id }), { ...both, managedBotId: null });
  assert.deepEqual(await TelegramGroup.find({ chatId: { $ne: "-540" } }).lean(), before);
  await TelegramGroup.deleteOne({ _id: both._id });
});

dbTest("the company bot is shared fairly: a big message does not hold up a small one", async () => {
  await TelegramSubscriber.insertMany(Array.from({ length: 160 }, (_, i) => ({ telegramUserId: `7${1000 + i}`, botKey: "platform", partnerId: w.pB, status: "active" })));
  await TelegramSubscriber.create({ telegramUserId: "79", botKey: "platform", partnerId: w.pA1, status: "active" });
  const big = await send(await as("B"), w.B, aud([w.B], { channels: false }));
  // The small one is written while the big one is already going out.
  const run = M.runDueMessages({ budgetMs: 20_000 });
  await new Promise((r) => setTimeout(r, 500));
  const small = await send(await as("A1"), w.A1, aud([w.A1]));
  assert.ok(big.ok && small.ok);
  await run;
  const order = calls.filter((c) => c.method === "sendMessage").map((c) => c.chat);
  assert.ok(order.indexOf("79") > 0 && order.indexOf("79") < order.length - 20, `small one went out at ${order.indexOf("79")} of ${order.length}`);
  assert.equal(new Set(order).size, order.length, "nobody got it twice");
  assert.deepEqual([...new Set(Object.values(await statuses(big.id)))], ["sent"]);
  assert.deepEqual(await statuses(small.id), { "79": "sent" });
});

test("a trader only reaches the AI broadcasts", () => {
  for (const p of ["/admin/telegram", "/admin/telegram-dashboard", "/api/admin/telegram/analytics", "/admin/login", "/api/admin/telegram/broadcasts", "/api/admin/telegram/broadcasts/x/retry", "/api/admin/telegram/deliveries", "/api/admin/telegram/deliveries/delete", "/api/admin/telegram/channels", "/api/admin/messaging/media", "/api/admin/messaging/media/x", "/api/admin/logout"]) assert.ok(traderMayAccess(p), p);
  for (const p of ["/admin", "/admin/partners", "/admin/users", "/admin/settings", "/admin/messages", "/admin/overview", "/api/admin/partners", "/api/admin/users", "/api/admin/leads", "/api/admin/payments", "/api/admin/settings", "/api/admin/messaging/messages", "/api/admin/messaging/bots", "/api/admin/insights/overview", "/api/admin/telegram/channels/x/disconnect", "/api/admin/change-password"]) assert.ok(!traderMayAccess(p), p);
  assert.ok(!subadminMayAccess("/admin/telegram") && !subadminMayAccess("/api/admin/telegram/broadcasts"));
  assert.equal(homeFor("trader"), "/admin/telegram");
});

dbTest("a trader never counts as an admin in the shared rules", async () => {
  const t = { email: "t", id: String(id()), role: "trader" as const };
  const s = await getScope(t);
  assert.deepEqual([s.all, s.team], [false, []]);
  assert.equal(await Partner.countDocuments(await partnerScope(t)), 0);
  assert.equal(await canAccessPartner(t, String(w.pAdmin)), false);
  assert.equal(await MediaFile.countDocuments(ownerFilter(s) as never), 0);
  assert.equal(String(ownerIdFor(t)), t.id);
});

dbTest("AI broadcast with photos and videos: own files only, sent as they are, once", async () => {
  const trader = id();
  const file = async (kind: "photo" | "video", owner: Types.ObjectId | null) => {
    const f = await MediaFile.create({ ownerAdminId: owner, name: "f", mime: kind === "photo" ? "image/png" : "video/mp4", kind, size: 4, parts: 1, ready: true, expiresAt: new Date(Date.now() + 9e6) });
    await MediaPart.create({ fileId: f._id, n: 0, data: Buffer.from("abcd"), expiresAt: f.expiresAt });
    return String(f._id);
  };
  const [p1, v1, foreign] = [await file("photo", trader), await file("video", trader), await file("photo", null)];
  assert.equal(typeof (await checkMedia([foreign], trader)), "string");
  const ok = await checkMedia([p1, v1], trader);
  assert.ok(Array.isArray(ok));
  await TelegramGroup.collection.insertMany(["-9501", "-9502"].map((chatId, i) => ({ chatId, title: chatId, chatType: "channel", active: true, partnerId: i ? w.pB : w.pAdmin, platformBot: true, isPrimary: true, connectedAt: new Date() })) as never);

  const b = await createBroadcast("", "t@x", { autoSend: true, media: ok as never });
  assert.equal(b.deliveries, 2);
  await generateBroadcast(b.id);
  const rows = await Delivery.find({ broadcastId: b.id }).lean();
  assert.deepEqual(rows.map((d) => [d.status, d.preview]), [["sent", ""], ["sent", ""]]);
  const groups = calls.filter((c) => c.method === "sendMediaGroup");
  assert.equal(groups.length, 2);
  assert.ok((groups[0].body as FormData).get("file0"), "uploaded for the first channel");
  assert.ok(!(groups[1].body as FormData).get("file0") && String((groups[1].body as FormData).get("media")).includes("big"), "reused for the second");
  assert.deepEqual(rows[0].telegramMessageIds, [7, 8]);
  assert.equal((await approveDelivery(String(rows[0]._id), rows[0].partnerId, rows[0].version) as { alreadySent?: boolean }).alreadySent, true);
  assert.equal(calls.length, 2);

  const doc = await Broadcast.findById(b.id).lean();
  const part = await serveMedia(new Request("https://site.test/x", { headers: { range: "bytes=1-2" } }), doc, "1");
  assert.deepEqual([part.status, part.headers.get("content-range"), await part.text()], [206, "bytes 1-2/4", "bc"]);
  assert.equal((await serveMedia(new Request("https://site.test/x"), doc, "2")).status, 404);

  // Next to a file Telegram allows 1024 characters: a longer rewrite is asked for again, shorter.
  const mocked = globalThis.fetch;
  const answers = ["x".repeat(1100), "Buy NIFTY"];
  process.env.GEMINI_API_KEY = "test";
  globalThis.fetch = (async (u: string, init?: RequestInit) => (String(u).includes("generativelanguage") ? Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify([answers.shift() ?? "Buy NIFTY"]) }] } }] }) : mocked(u, init))) as typeof fetch;
  calls = [];
  const one = await createBroadcast("Buy NIFTY now", "t@x", { autoSend: true, media: [ok[0]] as never });
  await Delivery.deleteOne({ broadcastId: one.id, partnerId: w.pB });
  await generateBroadcast(one.id).finally(() => { globalThis.fetch = mocked; });
  assert.deepEqual(calls.map((c) => [c.method, (c.body as FormData).get("caption")]), [["sendPhoto", "Buy NIFTY"]]);

  // A file that is gone fails clearly instead of sending the text alone.
  await MediaFile.deleteMany({ _id: { $in: [p1, v1] } });
  calls = [];
  const again = await createBroadcast("", "t@x", { autoSend: true, media: ok as never, scope: "primary" });
  await generateBroadcast(again.id);
  assert.deepEqual((await Delivery.find({ broadcastId: again.id }).lean()).map((d) => d.error), ["media_expired", "media_expired"]);
  assert.equal(calls.length, 0);
  await TelegramGroup.deleteMany({ chatId: { $in: ["-9501", "-9502"] } });
});

dbTest("deleting from channels: albums whole, unsent ones stopped, refusals reported, traders only their own", async () => {
  const g = { _id: id(), chatId: "-9601", title: "g", chatType: "channel", active: true, partnerId: w.pAdmin, platformBot: true, connectedAt: new Date() };
  await TelegramGroup.collection.insertOne(g as never);
  const post = async (createdBy: string, more: object, media = 0) => {
    const b = await Broadcast.create({ text: "x", createdBy, media: Array.from({ length: media }, () => ({ fileId: "f", kind: "photo" })) });
    const d = await Delivery.create({ broadcastId: b._id, groupId: g._id, partnerId: w.pAdmin, style: "s", status: "sent", telegramMessageId: 10, ...more });
    return String(d._id);
  };
  const st = async (i: string) => (await Delivery.findById(i).lean())!.status;
  const album = await post("t@x", { telegramMessageIds: [10, 11] }, 2);
  const waiting = await post("t@x", { status: "pending_approval", telegramMessageId: null });
  const gone = await post("t@x", { telegramMessageId: 20 });
  const old = await post("t@x", { telegramMessageId: 30 });
  const oldAlbum = await post("t@x", { telegramMessageId: 40 }, 2);
  const foreign = await post("boss@x", { telegramMessageId: 50 });
  answer = (c) => {
    const m = (c.body as { message_id?: number }).message_id;
    if (m === 20) return [400, { ok: false, error_code: 400, description: "Bad Request: message to delete not found" }];
    if (m === 30) return [400, { ok: false, error_code: 400, description: "Bad Request: message can't be deleted" }];
    return null;
  };
  const r = await deletePosts({ ids: [album, waiting, gone, old, oldAlbum, foreign] }, "t@x", "t@x");
  assert.deepEqual([r.deleted, r.stopped, r.skipped, r.failed.map((f) => f.id).sort()], [2, 1, 0, [old, oldAlbum, foreign].sort()]);
  assert.deepEqual(calls.map((c) => (c.body as { message_id: number }).message_id).sort(), [10, 11, 20, 30]);
  assert.ok(calls.every((c) => c.method === "deleteMessage" && c.chat === "-9601"));
  assert.deepEqual(await Promise.all([album, waiting, gone, old, oldAlbum, foreign].map(st)), ["deleted", "deleted", "deleted", "sent", "sent", "sent"]);
  // The admin may delete anyone's; a second try finds nothing left to do.
  calls = [];
  assert.equal((await deletePosts({ ids: [foreign, album] }, "root", null)).deleted, 1);
  assert.equal(calls.length, 1);
  await TelegramGroup.deleteOne({ _id: g._id });
});
