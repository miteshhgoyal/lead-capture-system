/** The club partner page, the minimal page, "Promote Broker" and the Telegram dashboard. */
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
import { clubExtrasOf, generateClubPage, generateLandingPage, isClubPage } from "@/lib/page-builder/club";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { findPlaceholders, PLACEHOLDER_KEYS } from "@/lib/page-builder/resolve";
import { hasPageConfig } from "@/lib/page-builder/validate";
import { telegramAnalytics } from "@/lib/telegram/analytics";
import { brokerLinkFor, type BrokerTeam } from "@/lib/telegram/broker-link";
import { brokerReach, createBroadcast, generateBroadcast } from "@/lib/telegram/deliveries";
import { BROKER_TEMPLATES, insertLink, maskLink, restoreLink } from "@/lib/telegram/promo";

const partner = { name: "Asha Trades", slug: "asha", logoUrl: "https://img.test/a.png", logoStyle: "profile" as const, theme: { primaryColor: "#0ea5e9" }, telegramLink: "https://t.me/asha" };
const html = (page: ReturnType<typeof generateClubPage>, more: object = {}) =>
  renderToString(createElement(LandingPage, { partner: { ...partner, ...more }, settings: DEFAULT_SETTINGS, isCustomPartner: true, page }));
const visible = (markup: string) => markup.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ");

test("club page: complete, free, partner branded, nothing of the reference brand", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const page = generateClubPage(partner, { seed });
    assert.ok(hasPageConfig(page), "every saved section is present");
    assert.ok(isClubPage(page));
    for (const key of findPlaceholders(page.contentConfig)) assert.ok((PLACEHOLDER_KEYS as readonly string[]).includes(key), key);
    const words = JSON.stringify(page.contentConfig);
    assert.doesNotMatch(words, /₹|\b50\s?cr\b|50CR Club/i, "no price, no 50cr branding");
    assert.equal(clubExtrasOf(page.contentConfig).form.button, "Join the room · Free");
  }
  assert.deepEqual(generateClubPage(partner, { seed: 5 }), generateClubPage(partner, { seed: 5 }));
  assert.ok(isClubPage(generateLandingPage(partner, {})));
  assert.ok(!isClubPage(generateLandingPage(partner, { archetype: "dev-tool" })), "other kinds of business keep the layout library");

  const markup = html(generateClubPage(partner, { seed: 3 }));
  const text = visible(markup);
  for (const s of ["Asha Trades", "The Edge", "The Room", "Manifesto", "Join the room", "Demo feed", "Risk Disclaimer"]) {
    assert.ok(text.includes(s), s);
  }
  assert.ok(!text.includes("{{"), "placeholders filled");
  // The capital-range question in the lead form is the only place rupees appear; nothing has a price.
  assert.doesNotMatch(text, /60,000|2,500|· ₹|First Month/);
  assert.ok(!markup.includes("https://t.me/asha"), "the channel link stays behind the form");
  assert.ok(!markup.includes('id="voices"'), "no testimonials, no Voices section");
  assert.ok(html(generateClubPage(partner, { seed: 3 }), { testimonials: [{ name: "Ravi", quote: "Clear levels." }] }).includes('id="voices"'));
});

test("minimal page: form and cards only, also over an older saved layout", () => {
  for (const page of [generateClubPage(partner, { seed: 3 }), generatePartnerPage(partner, { seed: 11, pro: true })]) {
    const markup = html(page as ReturnType<typeof generateClubPage>, { pageStyle: "minimal" });
    assert.ok(markup.includes('data-page="minimal"'));
    assert.ok(markup.includes('id="lead-form"'));
    assert.ok(markup.includes(partner.logoUrl));
    for (const id of ["edge", "room", "why", "manifesto"]) assert.ok(!markup.includes(`id="${id}"`), id);
  }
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
