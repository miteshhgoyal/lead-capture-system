import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

// Force a local *_test database and disable Redis before loading app modules.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/fcl_onboarding_test";
process.env.REDIS_URL = "off";
process.env.NEXT_PUBLIC_SITE_URL = "https://fcl.test";
process.env.APP_ENCRYPTION_KEY = "0".repeat(64);
process.env.IB_INTEGRATION_SECRET = "test-ib-integration-secret-32-chars!!";

import type { ChannelGateway } from "../lib/telegram/channel-gateway";

/** A Telegram account that lives in memory. */
function fakeTelegram() {
  const state = {
    created: [] as { id: string; title: string; username: string | null }[],
    takenNames: new Set<string>(),
    exported: 0,
    admins: [] as string[],
    members: new Set<string>(),
    joiners: [] as { id: string; accessHash: string; name: string }[],
    hasPhone: true,
    fail: {} as Partial<Record<keyof ChannelGateway, string>>,
  };
  let TelegramError: typeof import("../lib/telegram/channel-gateway").TelegramError;
  const boom = (method: keyof ChannelGateway) => {
    if (state.fail[method]) throw new TelegramError(state.fail[method]);
  };
  const byId = (id: string) => state.created.find((c) => c.id === id)!;
  const gateway: ChannelGateway = {
    checkUsername: async (u) => (boom("checkUsername"), state.takenNames.has(u) ? "taken" : "free"),
    createChannel: async (title) => {
      boom("createChannel");
      const c = { id: String(1000 + state.created.length), title, username: null };
      state.created.push(c);
      return { id: c.id, accessHash: "1" };
    },
    findCreated: async (title) => state.created.filter((c) => c.title === title).map((c) => ({ id: c.id, accessHash: "1" })),
    currentUsername: async (c) => byId(c.id).username,
    setUsername: async (c, u) => {
      boom("setUsername");
      if (state.takenNames.has(u)) return "taken";
      byId(c.id).username = u;
      return "ok";
    },
    inspect: async (link) =>
      "username" in link && link.username === "missing_one" ? { ok: false, reason: "No Telegram channel has that username." } : { ok: true, title: "Their Channel" },
    exportInvite: async (c) => (boom("exportInvite"), `https://t.me/+invite${c.id}${state.exported++ ? `-${state.exported}` : ""}`),
    findUserByPhone: async () => (boom("findUserByPhone"), state.hasPhone ? { id: "77", accessHash: "2" } : null),
    isMember: async (_c, u) => state.members.has(u.id),
    inviteJoiners: async () => state.joiners,
    promote: async (_c, u) => {
      boom("promote");
      state.admins.push(u.id);
    },
    addBot: async () => {},
    listMembers: async () => [],
    close: async () => {},
  };
  return { state, gateway, bind: (E: typeof TelegramError) => (TelegramError = E) };
}

describe("IB lead onboarding", () => {
  let lib: typeof import("../lib/ib-onboarding");
  let Partner: typeof import("../lib/models/Partner").Partner;
  let Onboarding: typeof import("../lib/models/Onboarding").Onboarding;
  let route: typeof import("../app/api/integrations/ib/onboarding/route");
  let dbConnect: typeof import("../lib/db").dbConnect;
  let tg: ReturnType<typeof fakeTelegram>;

  const lead = (over: object = {}) => ({
    externalRef: "ib-experts:lead:1", name: "Rahul Sharma", email: "rahul@example.com", phone: "+91 98765 43210",
    color: "#0f766e", channelMode: "ours", ...over,
  });
  const run = async (over: object = {}) => {
    const res = await lib.runOnboarding(lead(over));
    assert.ok(res.ok, res.ok ? "" : res.error);
    return res.onboarding;
  };

  before(async () => {
    ({ dbConnect } = await import("../lib/db"));
    ({ Partner } = await import("../lib/models/Partner"));
    ({ Onboarding } = await import("../lib/models/Onboarding"));
    lib = await import("../lib/ib-onboarding");
    route = await import("../app/api/integrations/ib/onboarding/route");
  });

  beforeEach(async () => {
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase();
    await Partner.syncIndexes();
    await Onboarding.syncIndexes();
    const { TelegramSession } = await import("../lib/models/ChannelStats");
    const { seal } = await import("../lib/secret-box");
    await TelegramSession.create({ status: "active", sessionEnc: seal("fake"), ownerAdminId: null });
    const gateway = await import("../lib/telegram/channel-gateway");
    tg = fakeTelegram();
    tg.bind(gateway.TelegramError);
    gateway.setChannelGateway(async () => tg.gateway);
  });

  after(async () => {
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase().catch(() => {});
    await conn.disconnect().catch(() => {});
  });

  it("creates the channel, a minimal page and a login, with an invite link to send by hand", async () => {
    const d = await run();
    assert.equal(d.channel.link, "https://t.me/RahulSharma");
    assert.equal(d.page.url, "https://fcl.test/rahul-sharma");
    assert.equal(d.invitation!.status, "manual");
    assert.equal(d.account!.loginId, "rahul@example.com");
    assert.equal(d.account!.defaultPassword, "Rahul@123");
    assert.equal(d.account!.loginUrl, "fcl.test/partner/login");
    assert.equal(
      d.message,
      [
        "Hi Rahul Sharma, your page is ready: https://fcl.test/rahul-sharma",
        "Partner login: fcl.test/partner/login",
        "ID: rahul@example.com",
        "Password: Rahul@123",
        "Please join your channel with this link so we can make you admin: https://t.me/+invite1000",
      ].join("\n")
    );
    const p = await Partner.findOne({ loginId: "rahul@example.com" }).lean();
    assert.equal(p!.pageStyle, "minimal");
    assert.equal(p!.theme.primaryColor, "#0f766e");
    assert.equal(p!.telegramLink, "https://t.me/RahulSharma");
    assert.equal(p!.phoneNumber, "9876543210");
    assert.equal(p!.mustChangePassword, true);
  });

  it("running again changes nothing and creates nothing", async () => {
    await run();
    const again = await run({ color: "#be123c", name: "Someone Else" });
    assert.equal(tg.state.created.length, 1);
    assert.equal(tg.state.exported, 1);
    assert.equal(await Partner.countDocuments(), 1);
    assert.equal(again.name, "Rahul Sharma");
    assert.equal(again.color, "#0f766e");
  });

  it("two calls at once create one of everything", async () => {
    const results = await Promise.all([lib.runOnboarding(lead()), lib.runOnboarding(lead())]);
    assert.equal(tg.state.created.length, 1);
    assert.equal(await Partner.countDocuments(), 1);
    assert.ok(results.some((r) => r.ok));
  });

  it("tries a close variation when the username is taken", async () => {
    tg.state.takenNames.add("RahulSharma");
    assert.equal((await run()).channel.link, "https://t.me/RahulSharma_Trading");
  });

  it("keeps the page when the channel fails, and a retry only creates the channel", async () => {
    tg.state.fail.createChannel = "Telegram asks to wait 5 minute(s) before trying again.";
    const first = await run();
    assert.equal(first.channel.status, "failed");
    assert.match(first.channel.error!, /wait 5/);
    assert.equal(first.page.status, "done");
    assert.equal(first.invitation!.status, "pending");
    assert.equal(first.message, null);

    delete tg.state.fail.createChannel;
    const second = await run();
    assert.equal(second.channel.status, "done");
    assert.equal(second.page.url, first.page.url);
    assert.equal(await Partner.countDocuments(), 1);
    assert.equal((await Partner.findOne().lean())!.telegramLink, "https://t.me/RahulSharma");
  });

  it("finishes the same channel when only the username failed", async () => {
    tg.state.fail.setUsername = "Telegram did not complete this. Please retry.";
    assert.equal((await run()).channel.status, "failed");
    delete tg.state.fail.setUsername;
    assert.equal((await run()).channel.status, "done");
    assert.equal(tg.state.created.length, 1);
  });

  it("adopts a channel whose creation reply was lost", async () => {
    const create = tg.gateway.createChannel;
    tg.gateway.createChannel = async (title, about) => {
      await create(title, about);
      throw new Error("connection lost");
    };
    assert.equal((await run()).channel.status, "failed");
    tg.gateway.createChannel = create;
    assert.equal((await run()).channel.status, "done");
    assert.equal(tg.state.created.length, 1);
  });

  it("capitalises the channel title and username", async () => {
    await run({ name: "rahul sharma" });
    assert.equal(tg.state.created[0].title, "Rahul Sharma");
    assert.equal(tg.state.created[0].username, "RahulSharma");
  });

  it("uses the preferred username, with a trading word when it is taken", async () => {
    tg.state.takenNames.add("Gold_Room");
    assert.equal((await run({ preferredUsername: "@gold_room" })).channel.link, "https://t.me/Gold_Room_Trading");
  });

  it("shows the invite link when the phone is hidden, then promotes whoever used it", async () => {
    tg.state.hasPhone = false;
    const d = await run();
    assert.equal(d.invitation!.status, "manual");
    assert.equal(d.invitation!.inviteLink, "https://t.me/+invite1000");

    tg.state.joiners = [{ id: "88", accessHash: "3", name: "Rahul S" }];
    const checked = await lib.getOnboardingJob("ib-experts:lead:1", true);
    assert.equal(checked!.invitation!.status, "admin");
    assert.equal(checked!.invitation!.joinedName, "Rahul S");
    assert.deepEqual(tg.state.admins, ["88"]);
  });

  it("makes them admin by phone however they joined, or by the link with another account", async () => {
    await run();
    tg.state.members.add("77");
    assert.equal((await lib.getOnboardingJob("ib-experts:lead:1", true))!.invitation!.status, "admin");

    tg.state.members.clear();
    await run({ externalRef: "ib-experts:lead:2", email: "two@example.com" });
    tg.state.joiners = [{ id: "88", accessHash: "3", name: "Rahul S" }];
    assert.equal((await lib.getOnboardingJob("ib-experts:lead:2", true))!.invitation!.status, "admin");
    assert.deepEqual(tg.state.admins, ["77", "88"]);
  });

  it("does not guess when several people used the link", async () => {
    tg.state.hasPhone = false;
    await run();
    tg.state.joiners = [{ id: "88", accessHash: "3", name: "A" }, { id: "89", accessHash: "3", name: "B" }];
    const d = await lib.getOnboardingJob("ib-experts:lead:1", true);
    assert.equal(d!.invitation!.status, "manual");
    assert.match(d!.invitation!.error!, /Several people/);
    assert.deepEqual(tg.state.admins, []);
  });

  it("replaces an old single-use link once, if nobody has joined with it", async () => {
    await run();
    await Onboarding.updateMany({}, { $set: { "invite.reusable": false, "invite.status": "sent" } });
    const d = await lib.getOnboardingJob("ib-experts:lead:1", true);
    assert.equal(d!.invitation!.inviteLink, "https://t.me/+invite1000-2");
    await lib.getOnboardingJob("ib-experts:lead:1", true);
    assert.equal(tg.state.exported, 2);
  });

  it("retries a failed promotion from the scheduler", async () => {
    tg.state.members.add("77");
    tg.state.fail.promote = "Telegram only allows a newly signed-in session to add admins after 24 hours. Retry later.";
    const d = await run();
    assert.equal(d.invitation!.status, "joined");
    assert.match(d.invitation!.error!, /24 hours/);
    delete tg.state.fail.promote;
    await Onboarding.updateMany({}, { $set: { "invite.checkedAt": new Date(Date.now() - 3_600_000) } });
    assert.equal(await lib.checkPendingInvites(), 1);
    assert.equal((await lib.getOnboardingJob("ib-experts:lead:1"))!.invitation!.status, "admin");
  });

  it("uses the lead's own channel without creating one or inviting anyone", async () => {
    const d = await run({ channelMode: "own", channelInput: "@rahul_calls" });
    assert.equal(d.channel.link, "https://t.me/rahul_calls");
    assert.equal(d.invitation, null);
    assert.equal(tg.state.created.length, 0);
    assert.equal(tg.state.exported, 0);
    assert.match(d.message!, /Please log in to the partner portal and complete the remaining onboarding steps\.$/);
    assert.doesNotMatch(d.message!, /Channel:/);
  });

  it("creates nothing until the lead's own channel is valid", async () => {
    for (const channelInput of ["not a channel!", "@missing_one"]) {
      const d = await run({ channelMode: "own", channelInput });
      assert.equal(d.channel.status, "failed", channelInput);
      assert.equal(d.page.status, "pending");
    }
    assert.equal(await Partner.countDocuments(), 0);
    assert.equal((await run({ channelMode: "own", channelInput: "t.me/+AbCd_123" })).page.status, "done");
  });

  it("does not reset an account that already exists for the email", async () => {
    await Partner.create({
      name: "Rahul Sharma", slug: "rahul", email: "rahul@example.com", loginId: "rahul@example.com", passwordHash: "salt:hash",
      telegramLink: "https://t.me/old_channel", theme: { primaryColor: "#111111" },
    });
    const d = await run();
    assert.equal(await Partner.countDocuments(), 1);
    const p = await Partner.findOne().select("+passwordHash").lean();
    assert.equal(p!.passwordHash, "salt:hash");
    assert.equal(p!.telegramLink, "https://t.me/old_channel");
    assert.equal(p!.theme.primaryColor, "#111111");
    assert.equal(p!.mustChangePassword, false);
    assert.equal(d.page.url, "https://fcl.test/rahul");
    assert.equal(d.page.existed, true);
    assert.equal(d.account!.defaultPassword, null);
    assert.match(d.message!, /Password: the one you already use \(unchanged\)/);
  });

  it("reports an unusable phone on the page step and recovers once fixed", async () => {
    const d = await run({ phone: "123" });
    assert.equal(d.page.status, "failed");
    assert.match(d.page.error!, /phone number/);
    assert.equal((await run()).page.status, "done");
    assert.equal(tg.state.created.length, 1);
  });

  it("says what to do when no Telegram account is connected", async () => {
    const { TelegramSession } = await import("../lib/models/ChannelStats");
    await TelegramSession.deleteMany({});
    const d = await run();
    assert.match(d.channel.error!, /Messages > Connections/);
    assert.equal(d.page.status, "done");
  });

  it("derives usernames and default passwords from the name", () => {
    assert.equal(lib.defaultPassword("dr. anil kumar"), "Anil@123");
    assert.equal(lib.usernameCandidates("José Peña", "x@y.com")[0], "JosePena");
    assert.equal(lib.usernameCandidates("राहुल", "trader.raj@y.com")[0], "TraderRaj");
    for (const u of lib.usernameCandidates("Om", "om@y.com")) assert.match(u, /^[A-Z][A-Za-z0-9_]{4,31}$/);
    // Digits come last, one digit first, then two, and so on.
    const digits = lib.usernameCandidates("Rahul Sharma", "x@y.com").flatMap((u) => /^RahulSharma(\d+)$/.exec(u)?.[1].length ?? []);
    assert.deepEqual(digits, [...digits].sort((a, b) => a - b));
    assert.equal(digits.filter((n) => n === 1).length, 9);
  });

  it("is closed without the shared secret", async () => {
    const url = "http://fcl.test/api/integrations/ib/onboarding";
    assert.equal((await route.POST(new Request(url, { method: "POST", body: "{}" }))).status, 401);
    assert.equal((await route.GET(new Request(`${url}?externalRef=x`))).status, 401);
    const headers = { authorization: `Bearer ${process.env.IB_INTEGRATION_SECRET}` };
    const res = await route.GET(new Request(`${url}?externalRef=x`, { headers }));
    assert.deepEqual(await res.json(), { ok: true, onboarding: null });
  });
});
