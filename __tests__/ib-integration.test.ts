import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

// Force local *_test database and disable Redis before loading app modules.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/fcl_ib_test";
process.env.REDIS_URL = "off";
process.env.NEXT_PUBLIC_SITE_URL = "https://fcl.test";

describe("IB integration API (/api/integrations/ib/partners)", () => {
  let dbConnect: typeof import("../lib/db").dbConnect;
  let Partner: typeof import("../lib/models/Partner").Partner;
  let partnersPost: typeof import("../app/api/integrations/ib/partners/route").POST;
  let checkSlugPost: typeof import("../app/api/integrations/ib/partners/check-slug/route").POST;
  let partnerGet: typeof import("../app/api/integrations/ib/partners/[id]/route").GET;
  let partnerPatch: typeof import("../app/api/integrations/ib/partners/[id]/route").PATCH;

  const SECRET = "test-ib-integration-secret-32-chars!!";

  before(async () => {
    ({ dbConnect } = await import("../lib/db"));
    ({ Partner } = await import("../lib/models/Partner"));
    ({ POST: partnersPost } = await import("../app/api/integrations/ib/partners/route"));
    ({ POST: checkSlugPost } = await import("../app/api/integrations/ib/partners/check-slug/route"));
    ({ GET: partnerGet, PATCH: partnerPatch } = await import("../app/api/integrations/ib/partners/[id]/route"));

    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase();
    await Partner.syncIndexes();
  });

  after(async () => {
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase().catch(() => {});
    await conn.disconnect().catch(() => {});
  });

  function makeReq(url: string, method: string, body?: unknown, token?: string) {
    return new Request(url, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(token !== undefined ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  it("rejects all calls when IB_INTEGRATION_SECRET is unset or invalid", async () => {
    delete process.env.IB_INTEGRATION_SECRET;
    const rUnset = await checkSlugPost(makeReq("http://fcl.test/api/integrations/ib/partners/check-slug", "POST", { slug: "aman" }, SECRET));
    assert.equal(rUnset.status, 503);

    process.env.IB_INTEGRATION_SECRET = SECRET;
    const rMissing = await checkSlugPost(makeReq("http://fcl.test/api/integrations/ib/partners/check-slug", "POST", { slug: "aman" }));
    assert.equal(rMissing.status, 401);

    const rWrong = await checkSlugPost(makeReq("http://fcl.test/api/integrations/ib/partners/check-slug", "POST", { slug: "aman" }, "wrong-secret"));
    assert.equal(rWrong.status, 401);
  });

  it("checks slug availability and suggests an alternative for reserved/taken slugs", async () => {
    process.env.IB_INTEGRATION_SECRET = SECRET;
    const r1 = await checkSlugPost(makeReq("http://fcl.test/api/integrations/ib/partners/check-slug", "POST", { slug: "admin" }, SECRET));
    assert.equal(r1.status, 200);
    const d1 = await r1.json();
    assert.equal(d1.available, false);
    assert.equal(d1.suggestedSlug, "admin-2");

    const r2 = await checkSlugPost(makeReq("http://fcl.test/api/integrations/ib/partners/check-slug", "POST", { slug: "aman-fx" }, SECRET));
    const d2 = await r2.json();
    assert.equal(d2.available, true);
    assert.equal(d2.slug, "aman-fx");
  });

  it("enforces FCL phone, email and Telegram channel/invite validation", async () => {
    process.env.IB_INTEGRATION_SECRET = SECRET;
    const badPhone = await partnersPost(
      makeReq(
        "http://fcl.test/api/integrations/ib/partners",
        "POST",
        {
          externalRef: "lead-bad-1",
          name: "Bad Phone",
          email: "badphone@example.com",
          phoneCountryCode: "+91",
          phoneNumber: "1234567890",
          telegramLink: "https://t.me/badphone",
        },
        SECRET
      )
    );
    assert.equal(badPhone.status, 400);

    const badTg = await partnersPost(
      makeReq(
        "http://fcl.test/api/integrations/ib/partners",
        "POST",
        {
          externalRef: "lead-bad-2",
          name: "Bad Link",
          email: "badtg@example.com",
          phoneCountryCode: "+91",
          phoneNumber: "9876543210",
          telegramLink: "https://example.com/not-telegram",
        },
        SECRET
      )
    );
    assert.equal(badTg.status, 400);
  });

  it("creates partner idempotently on externalRef, accepts invite links, never repeats password, and supports GET/PATCH", async () => {
    process.env.IB_INTEGRATION_SECRET = SECRET;
    const payload = {
      externalRef: "ib-lead-101",
      name: "Aman Trader",
      email: "aman.trader@example.com",
      phoneCountryCode: "+91",
      phoneNumber: "9876543210",
      telegramLink: "https://t.me/+PrivateInvite123",
      instagram: "https://instagram.com/amantrader",
    };

    const createRes = await partnersPost(makeReq("http://fcl.test/api/integrations/ib/partners", "POST", payload, SECRET));
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.ok, true);
    assert.equal(created.created, true);
    assert.equal(created.partner.externalRef, "ib-lead-101");
    assert.equal(created.partner.url, `https://fcl.test/${created.partner.slug}`);
    assert.equal(created.partner.telegramLink, "https://t.me/+PrivateInvite123");
    assert.ok(created.credentials?.loginId);
    assert.ok(created.credentials?.password?.length >= 10);

    // Repeat call with same externalRef must return same partner with credentials: null
    const replayRes = await partnersPost(makeReq("http://fcl.test/api/integrations/ib/partners", "POST", payload, SECRET));
    assert.equal(replayRes.status, 200);
    const replayed = await replayRes.json();
    assert.equal(replayed.created, false);
    assert.equal(replayed.partner.id, created.partner.id);
    assert.equal(replayed.credentials, null);

    // GET never returns password or passwordHash
    const getRes = await partnerGet(makeReq(`http://fcl.test/api/integrations/ib/partners/${created.partner.id}`, "GET", undefined, SECRET), {
      params: Promise.resolve({ id: created.partner.id }),
    });
    assert.equal(getRes.status, 200);
    const got = await getRes.json();
    assert.equal(got.partner.slug, created.partner.slug);
    assert.equal("passwordHash" in got.partner, false);
    assert.equal("password" in got.partner, false);

    // PATCH updates channel link cleanly without exposing password
    const patchRes = await partnerPatch(
      makeReq(
        `http://fcl.test/api/integrations/ib/partners/${created.partner.id}`,
        "PATCH",
        { telegramLink: "https://t.me/amantrader_public" },
        SECRET
      ),
      { params: Promise.resolve({ id: created.partner.id }) }
    );
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.partner.telegramLink, "https://t.me/amantrader_public");
    assert.equal("passwordHash" in patched.partner, false);
  });

  it("puts the partner under the chosen or email-matched sub-admin and can move it", async () => {
    process.env.IB_INTEGRATION_SECRET = SECRET;
    const { AdminUser } = await import("../lib/models/AdminUser");
    const { GET: subadminsGet } = await import("../app/api/integrations/ib/subadmins/route");
    const base = { passwordHash: "x", role: "subadmin" as const };
    const lead = await AdminUser.create({ ...base, name: "Lead Sub", email: "lead.sub@example.com" });
    const agent = await AdminUser.create({ ...base, name: "Agent Sub", email: "agent.sub@example.com" });
    const off = await AdminUser.create({ ...base, name: "Off Sub", email: "off.sub@example.com", isActive: false });
    const url = "http://fcl.test/api/integrations/ib/partners";

    assert.equal((await subadminsGet(makeReq(url, "GET"))).status, 401);
    const listed = await (await subadminsGet(makeReq(url, "GET", undefined, SECRET))).json();
    assert.deepEqual(listed.subadmins.map((s: { name: string }) => s.name).sort(), ["Agent Sub", "Lead Sub"]);
    assert.equal("passwordHash" in listed.subadmins[0], false);

    let n = 0;
    const create = async (extra: object) => {
      n += 1;
      const res = await partnersPost(
        makeReq(url, "POST", { externalRef: `own-${n}`, name: `Owner Case ${n}`, email: `own${n}@example.com`, phoneNumber: "9876543210", telegramLink: "https://t.me/ownercase", ...extra }, SECRET)
      );
      return { status: res.status, body: await res.json() };
    };
    // Nearest person in the chain wins; inactive sub-admins are passed over.
    const auto = await create({ ownerEmails: ["off.sub@example.com", "Agent.Sub@example.com", "lead.sub@example.com"] });
    assert.equal(auto.body.partner.subadmin.id, String(agent._id));
    assert.equal(String((await Partner.findById(auto.body.partner.id).lean())!.createdByAdminId), String(agent._id));
    const chosen = await create({ subadminId: String(lead._id), ownerEmails: ["agent.sub@example.com"] });
    assert.equal(chosen.body.partner.subadmin.id, String(lead._id));
    assert.equal((await create({ ownerEmails: ["nobody@example.com"] })).body.partner.subadmin, null);
    assert.equal((await create({ subadminId: String(off._id) })).status, 400);

    const move = async (subadminId: string | null) => {
      const id = auto.body.partner.id;
      const res = await partnerPatch(makeReq(`${url}/${id}`, "PATCH", { subadminId }, SECRET), { params: Promise.resolve({ id }) });
      return { status: res.status, body: await res.json() };
    };
    assert.equal((await move(String(lead._id))).body.partner.subadmin.name, "Lead Sub");
    assert.equal((await move(String(off._id))).status, 400);
    assert.equal((await move(null)).body.partner.subadmin, null);
  });
});
