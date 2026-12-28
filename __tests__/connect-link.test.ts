import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/fcl_connect_link_test";
process.env.REDIS_URL = "off";

describe("lasting channel connect link", () => {
  let dbConnect: typeof import("../lib/db").dbConnect;
  before(async () => {
    ({ dbConnect } = await import("../lib/db"));
    await (await dbConnect()).connection.db!.dropDatabase();
  });
  after(async () => {
    const conn = await dbConnect();
    await conn.connection.db!.dropDatabase().catch(() => {});
    await conn.disconnect().catch(() => {});
  });

  it("connects every channel of whoever started it, until a new link is made", async () => {
    const { ConnectLink } = await import("../lib/models/ConnectLink");
    const { TelegramGroup } = await import("../lib/models/TelegramGroup");
    const { mongoCrm } = await import("../bot/crm");
    await Promise.all([ConnectLink.init(), TelegramGroup.init()]);
    await ConnectLink.create({ code: "abcdefghijklmnop" });
    const add = (chatId: string, addedBy = 42) => mongoCrm.connect({ chatId, chatType: "channel", title: chatId, username: null, addedBy, addedByName: "guest" });

    assert.equal((await add("-1001")).ok, false);
    const bound = await mongoCrm.bind!("abcdefghijklmnop", { id: 42 } as never);
    assert.deepEqual(bound, { ok: true, lasting: true, name: "the admin" });
    assert.equal((await add("-1001")).ok, true);
    assert.equal((await add("-1002")).ok, true);
    assert.equal((await add("-1003", 43)).ok, false);
    const groups = await TelegramGroup.find({ active: true }).lean();
    assert.equal(groups.length, 2);
    assert.ok(groups.every((g) => g.teamOwned && !g.partnerId));

    await ConnectLink.updateOne({}, { $set: { code: "ponmlkjihgfedcba", users: [] } });
    assert.equal((await mongoCrm.bind!("abcdefghijklmnop", { id: 42 } as never)).ok, false);
    assert.equal((await add("-1004")).ok, false);
  });
});
