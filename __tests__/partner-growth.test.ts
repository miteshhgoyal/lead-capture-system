/** Partner page wording, the minimal page, "Promote Broker" and the Telegram dashboard. */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import mongoose, { Types } from "mongoose";

// A throwaway database on this machine; never the one in .env. Skipped when no local MongoDB runs.
const DB = `fcl_growth_test_${process.pid}`;
Object.assign(process.env, {
  MONGODB_URI: `mongodb://127.0.0.1:27017/${DB}`,
  REDIS_URL: "off",
  APP_ENCRYPTION_KEY: "ab".repeat(32),
  BOT_TOKEN: "111:platform-token-for-tests-aaaaaaaaaaaa",
  GEMINI_API_KEY: "test",
  NEXT_PUBLIC_SITE_URL: "https://site.test",
});
let up = false;
const dbTest = (name: string, fn: () => Promise<void>) => test(name, async (t) => (up ? fn() : t.skip("no local MongoDB")));

import { LandingPage } from "@/components/landing/LandingPage";
import { makeRange, dayOf, addDays } from "@/lib/app-time";
import { dbConnect } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { Broadcast } from "@/lib/models/Broadcast";
import { ChannelDay, ChannelPost } from "@/lib/models/ChannelStats";
import { Delivery } from "@/lib/models/Delivery";
import { Partner } from "@/lib/models/Partner";
import { SiteSettings } from "@/lib/models/SiteSettings";
import { TelegramGroup } from "@/lib/models/TelegramGroup";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { ensurePartnerPage } from "@/lib/page-builder/persist";
import { RETIRED_TEMPLATE_ID } from "@/lib/page-style";
import { telegramAnalytics } from "@/lib/telegram/analytics";
import { brokerLinkFor, type BrokerTeam } from "@/lib/telegram/broker-link";
import { brokerReach, createBroadcast, generateBroadcast } from "@/lib/telegram/deliveries";
import { BROKER_TEMPLATES, insertLink, maskLink, restoreLink } from "@/lib/telegram/promo";

const partner = { name: "Asha Trades", slug: "asha", logoUrl: "https://img.test/a.png", logoStyle: "profile" as const, theme: { primaryColor: "#0ea5e9" }, telegramLink: "https://t.me/asha" };
const shuffled = (seed: number) => generatePartnerPage(partner, { seed, pro: true, archetype: "webinar" });
/** Layouts load lazily; outside Next they render a placeholder until loaded, so render until none is left. */
const html = async (page: ReturnType<typeof shuffled>, more: object = {}) => {
  const element = createElement(LandingPage, { partner: { ...partner, ...more }, settings: DEFAULT_SETTINGS, isCustomPartner: true, page });
  let markup = renderToString(element);
  for (let tries = 0; markup.includes("min-h-[420px]") && tries < 50; tries++) {
    await new Promise((done) => setTimeout(done, 20));
    markup = renderToString(element);
  }
  return markup;
};
const visible = (markup: string) => markup.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ");

test("full page: shuffled designs as before, with the trading room wording", () => {
  const styles = new Set<string>();
  const heroes = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const page = shuffled(seed);
    styles.add(page.themeConfig.styleId!);
    heroes.add(page.layoutConfig.hero);
    const words = JSON.stringify(page.contentConfig);
    assert.match(page.contentConfig.meta.title, /Free Private Gold Trading Room/);
    assert.doesNotMatch(words, /₹|\b50\s?cr\b|webinar|Zoom/i, "free, no other brand, no webinar wording");
  }
  assert.ok(styles.size >= 4 && heroes.size >= 8, `styles ${styles.size}, heroes ${heroes.size}`);
});

test("minimal page: header, hero with the form and footer, in every shuffled design", async () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 40; seed++) {
    const page = shuffled(seed);
    seen.add(page.layoutConfig.hero);
    const markup = await html(page, { pageStyle: "minimal" });
    const full = await html(page);
    assert.ok(markup.includes('id="lead-form"'), `form in ${page.layoutConfig.hero}`);
    assert.ok(visible(markup).includes("Join The Room"), page.layoutConfig.hero);
    assert.ok(markup.length < full.length);
    for (const id of ["learn", "how", "mentor", "faq"]) assert.ok(!markup.includes(`id="${id}"`), `${id} on ${page.layoutConfig.hero}`);
    for (const [, id] of markup.matchAll(/href="#([a-z][\w-]*)"/gi)) assert.ok(markup.includes(`id="${id}"`), `dead link #${id} on ${page.layoutConfig.hero}`);
    assert.ok(!markup.includes("https://t.me/asha"), "the channel link stays behind the form");
  }
  assert.ok(seen.size >= 8, "many hero layouts");
});

test("broker link: the partner's own, else ours, never another domain", () => {
  const team: BrokerTeam = {
    adminUrl: "https://bynix.test/join",
    nodes: [{ id: "s1", name: "Sub", parentId: null, isActive: true, link: { url: "https://bynix.test/sub" } as never }],
  };
  assert.deepEqual(brokerLinkFor({ bynixReferralLink: "https://bynix.test/r/ME" }, team), { block: "https://bynix.test/r/ME", source: "partner" });
  assert.deepEqual(brokerLinkFor({}, team), { block: "https://bynix.test/join", source: "team" });
  assert.deepEqual(brokerLinkFor({ createdByAdminId: "s1" }, team), { block: "https://bynix.test/sub", source: "team" });
  assert.deepEqual(brokerLinkFor({ bynixReferralLink: "https://evil.test/x" }, team), { block: "https://bynix.test/join", source: "team" });
  assert.deepEqual(brokerLinkFor({ bynixReferralLink: "AB12" }, team), { block: "https://bynix.test/join\nReferral code: AB12", source: "partner" });
  assert.equal(brokerLinkFor({}, { adminUrl: "", nodes: [] }), null);
});

test("broker promo text: the link survives the rewrite exactly once", () => {
  const link = "https://bynix.test/r/ME";
  for (const t of BROKER_TEMPLATES) {
    const source = insertLink(t.text, link);
    assert.ok(source.includes(link) && !source.includes("{broker_link}"));
    assert.ok(!maskLink(source, link).includes(link));
  }
  assert.equal(insertLink("No placeholder", link), `No placeholder\n\n${link}`);
  const masked = "Join [[BROKER_LINK]] and see https://site.test/asha";
  assert.equal(restoreLink("Open [ BROKER LINK ] now, again [[BROKER_LINK]]. https://site.test/asha https://made.up/x", link, masked), `Open ${link} now, again . https://site.test/asha`);
  assert.equal(restoreLink("The model lost it", link, masked), `The model lost it\n\n${link}`);
});

/* ── with a database ─────────────────────────────────────────── */

const realFetch = globalThis.fetch;
const prompts: string[] = [];
const sentTexts: string[] = [];
const ids = { a: new Types.ObjectId(), b: new Types.ObjectId() };

before(async () => {
  up = await mongoose.createConnection(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 1500 }).asPromise().then((c) => c.close().then(() => true), () => false);
  if (!up) return;
  let messageId = 100;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}"));
    if (String(url).includes("generativelanguage")) {
      const prompt = String(body.contents[0].parts[0].text);
      prompts.push(prompt);
      return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify([`Version ${prompts.length}: open it here [[BROKER_LINK]] ⚠️ risk`]) }] } }] });
    }
    if (String(url).includes("api.telegram.org")) {
      sentTexts.push(String(body.text));
      return Response.json({ ok: true, result: { message_id: ++messageId } });
    }
    throw new Error(`unexpected request to ${url}`);
  }) as typeof fetch;
  await dbConnect();
  await SiteSettings.collection.insertOne({ key: "main", bynixSignupUrl: "https://bynix.test/join" });
  await Partner.collection.insertMany([
    { _id: ids.a, name: "Asha", slug: "asha", isActive: true, style: "Hinglish casual", bynixReferralLink: "https://bynix.test/r/ASHA" },
    { _id: ids.b, name: "Bala", slug: "bala", isActive: true, style: "Hinglish casual" },
  ] as never);
  await TelegramGroup.collection.insertMany([ids.a, ids.b].map((partnerId, i) => ({ chatId: `-70${i}`, title: `ch${i}`, chatType: "channel", active: true, partnerId, platformBot: true, isPrimary: true, connectedAt: new Date() })) as never);
});
after(async () => {
  globalThis.fetch = realFetch;
  if (!up) return;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

dbTest("broker promo: each channel gets its own link and wording", async () => {
  assert.deepEqual(await brokerReach("all").then((r) => [r.channels, r.own, r.ours, r.none]), [2, 1, 1, 0]);
  const b = await createBroadcast(BROKER_TEMPLATES[0].text, "t@x", { autoSend: true });
  assert.deepEqual([b.deliveries, b.skipped], [2, 0]);
  await generateBroadcast(b.id);

  assert.equal((await Broadcast.findById(b.id).lean())!.promo, true);
  const rows = await Delivery.find({ broadcastId: b.id }).sort({ promoLink: 1 }).lean();
  assert.deepEqual(rows.map((d) => d.status), ["sent", "sent"]);
  assert.deepEqual(sentTexts.map((s) => /https:\/\/bynix\.test\/\S+/.exec(s)![0]).sort(), ["https://bynix.test/join", "https://bynix.test/r/ASHA"]);
  assert.notEqual(sentTexts[0], sentTexts[1]);
  assert.ok(prompts.every((p) => !p.includes("bynix.test")), "the model never sees the link");
  const hint = (p: string) => /Hinglish casual\. ([^.]+)\./.exec(p)?.[1];
  assert.notEqual(hint(prompts[0]), hint(prompts[1]), "a different angle per channel");
});

dbTest("Telegram dashboard: audience carried forward, views matched to broadcasts", async () => {
  const [g1, g2] = await TelegramGroup.find().sort({ chatId: 1 }).lean();
  const today = dayOf(Date.now());
  await ChannelDay.create([
    { channelId: g1._id, day: addDays(today, -3), followers: 100 },
    { channelId: g2._id, day: addDays(today, -2), followers: 50 },
    { channelId: g1._id, day: today, followers: 120 },
  ]);
  await ChannelPost.updateMany({ channelId: g1._id }, { $set: { views: 40, reactions: 4, forwards: 1 } });
  const a = await telegramAnalytics(makeRange(addDays(today, -6), today));
  assert.equal(a.channels, 2);
  assert.equal(a.totals.followers, 170);
  assert.deepEqual(a.series.slice(-4).map((d) => d.followers), [100, 150, 150, 170]);
  assert.equal(a.series[0].followers, null, "unknown is not zero");
  assert.equal(a.totals.views, 40);
  assert.equal(a.broadcasts.length, 1);
  assert.deepEqual([a.broadcasts[0].channels, a.broadcasts[0].measured, a.broadcasts[0].views], [2, 1, 40]);
  assert.equal(await ChannelPost.countDocuments({ views: null }), 1);
});

dbTest("a page saved in the withdrawn single design gets a shuffled one again", async () => {
  const old = shuffled(5);
  const _id = new Types.ObjectId();
  await Partner.collection.insertOne({ _id, name: "Old", slug: "old", isActive: true, ...old, themeConfig: { ...old.themeConfig, styleId: undefined, templateId: RETIRED_TEMPLATE_ID }, templateId: RETIRED_TEMPLATE_ID } as never);
  const page = await ensurePartnerPage((await Partner.findById(_id).lean())!);
  assert.notEqual(page.themeConfig.templateId, RETIRED_TEMPLATE_ID);
  assert.ok(page.themeConfig.styleId);
  const saved = (await Partner.findById(_id).lean())!;
  assert.equal(saved.themeConfig!.styleId, page.themeConfig.styleId);
  assert.deepEqual(await ensurePartnerPage(saved), saved, "and only once");
});
