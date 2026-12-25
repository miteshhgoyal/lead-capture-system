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
});
