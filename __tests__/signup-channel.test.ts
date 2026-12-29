import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

// Force a local *_test database and disable Redis before loading app modules.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/fcl_signup_channel_test";
process.env.REDIS_URL = "off";
process.env.APP_ENCRYPTION_KEY = "0".repeat(64);
process.env.BOT_TOKEN = "123456:test-token";
delete process.env.TELEGRAM_SIGNUP_CHANNEL_PUBLIC;

import type { ChannelGateway } from "../lib/telegram/channel-gateway";

const TOKEN = "11111111-1111-4111-8111-111111111111";
const input = { token: TOKEN, name: "rahul sharma", email: "rahul@example.com" };

describe("instant channel on sign-up", () => {
  let lib: typeof import("../lib/signup-channel");
  let dbConnect: typeof import("../lib/db").dbConnect;
  let ChannelReservation: typeof import("../lib/models/ChannelReservation").ChannelReservation;
  const realFetch = globalThis.fetch;
  const state = { created: 0, bots: [] as string[], botFails: false, joiners: [] as { id: string; accessHash: string }[], admins: [] as string[], onceLinks: 0, members: [] as { id: string; accessHash: string; name: string }[] };
  const gateway = {
    createChannel: async () => ({ id: String(500 + state.created++), accessHash: "9" }),
    findCreated: async () => [],
    currentUsername: async () => null,
    setUsername: async () => {
      throw new Error("A wait of 120 seconds is required");
    },
    exportInvite: async (c: { id: string }, o?: { once?: boolean }) => (o?.once ? `https://t.me/+owner${++state.onceLinks}` : `https://t.me/+invite${c.id}`),
    inviteJoiners: async () => state.joiners,
    isMember: async () => true,
    findUserByPhone: async () => null,
    listMembers: async () => state.members,
    promote: async (_c: unknown, u: { id: string }) => void state.admins.push(u.id),
    addBot: async (_c: unknown, username: string) => {
      if (state.botFails) throw new Error("FRESH_CHANGE_ADMINS_FORBIDDEN");
      state.bots.push(username);
    },
    close: async () => {},
  } as unknown as ChannelGateway;

  before(async () => {
    globalThis.fetch = async () => Response.json({ ok: true, result: { id: 1, username: "fcl_test_bot" } });
    ({ dbConnect } = await import("../lib/db"));
    ({ ChannelReservation } = await import("../lib/models/ChannelReservation"));
    lib = await import("../lib/signup-channel");
  });

  beforeEach(async () => {
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase();
    await ChannelReservation.syncIndexes();
    const { TelegramSession } = await import("../lib/models/ChannelStats");
    const { seal } = await import("../lib/secret-box");
    await TelegramSession.create({ status: "active", sessionEnc: seal("fake"), ownerAdminId: null });
    (await import("../lib/telegram/channel-gateway")).setChannelGateway(async () => gateway);
    Object.assign(state, { created: 0, bots: [], botFails: false, joiners: [], admins: [], onceLinks: 0, members: [] });
  });

  after(async () => {
    globalThis.fetch = realFetch;
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase().catch(() => {});
    await conn.disconnect().catch(() => {});
  });

  it("makes one private channel with the bot as admin, however often it is asked", async () => {
    const first = await lib.createSignupChannel(input);
    assert.deepEqual(first, { link: "https://t.me/+invite500", title: "Rahul Sharma" });
    assert.deepEqual(await lib.createSignupChannel(input), first);
    assert.equal(state.created, 1);
    assert.deepEqual(state.bots, ["fcl_test_bot"]);
  });

  it("finishes the same channel when adding the bot failed", async () => {
    state.botFails = true;
    await assert.rejects(lib.createSignupChannel(input));
    assert.equal(await lib.pendingSignupChannel(TOKEN), null);
    state.botFails = false;
    await lib.createSignupChannel(input);
    assert.equal(state.created, 1);
  });

  it("connects the channel to the partner, once, as the landing-page channel", async () => {
    const { link } = await lib.createSignupChannel(input);
    const { Partner } = await import("../lib/models/Partner");
    const { TelegramGroup } = await import("../lib/models/TelegramGroup");
    const partner = await Partner.create({ name: "Rahul Sharma", slug: "rahul", telegramLink: link });
    await lib.claimSignupChannel(TOKEN, partner);
    const other = await Partner.create({ name: "Someone Else", slug: "else", telegramLink: link });
    await lib.claimSignupChannel(TOKEN, other);

    const groups = await TelegramGroup.find().lean();
    assert.equal(groups.length, 1);
    assert.equal(groups[0].chatId, "-100500");
    assert.equal(String(groups[0].partnerId), String(partner._id));
    assert.equal(groups[0].isPrimary, true);
    // Never the account that made it: later channels must not be matched to this partner by it.
    assert.equal((await Partner.findById(partner._id).lean())!.telegramUserId, undefined);
  });

  it("makes the partner admin once they join with their own link", async () => {
    const { link } = await lib.createSignupChannel(input);
    const { Partner } = await import("../lib/models/Partner");
    const partner = await Partner.create({ name: "Rahul Sharma", slug: "rahul", telegramLink: link });
    await lib.claimSignupChannel(TOKEN, partner);

    const invite = "https://t.me/+owner1";
    assert.deepEqual(await lib.makeOwnerAdmin(partner, false), { admin: false, invite });
    assert.deepEqual(await lib.makeOwnerAdmin(partner, true), { admin: false, invite, members: [] });
    // Another number, joined through the lead link: they pick themselves, and only a subscriber can be picked.
    state.members = [{ id: "88", accessHash: "3", name: "Rahul (@rahul2)" }];
    assert.deepEqual(await lib.makeOwnerAdmin(partner, true), { admin: false, invite, members: [{ id: "88", name: "Rahul (@rahul2)" }] });
    assert.equal((await lib.makeOwnerAdmin(partner, true, "999"))!.admin, false);
    assert.deepEqual(state.admins, []);
    state.joiners = [{ id: "77", accessHash: "2" }];
    assert.deepEqual(await lib.makeOwnerAdmin(partner, true), { admin: true, invite: null });
    assert.deepEqual(state.admins, ["77"]);
    assert.equal(await lib.ownerChannel(partner), null);
  });

  it("still finishes, with a private link, when Telegram refuses a public username", async () => {
    process.env.TELEGRAM_SIGNUP_CHANNEL_PUBLIC = "1";
    try {
      assert.equal((await lib.createSignupChannel(input)).link, "https://t.me/+invite500");
    } finally {
      delete process.env.TELEGRAM_SIGNUP_CHANNEL_PUBLIC;
    }
  });
});
