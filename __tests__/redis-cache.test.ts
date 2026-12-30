import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cacheDel, cacheDelPrefix, cacheGet, cacheSet, cacheWrap, redisRateLimit, redisRateLimitReset } from "../lib/redis";
import { hashPasswordAsync, verifyPasswordAsync } from "../lib/admin-auth";

describe("Redis cache fallback & async scrypt", () => {
  it("caches, deduplicates inflight calls, and invalidates by key and prefix", async () => {
    await cacheDelPrefix("test:");
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return { ok: true, n: calls };
    };

    const [a, b] = await Promise.all([
      cacheWrap("test:item:1", 30, loader, { l1TtlMs: 5_000 }),
      cacheWrap("test:item:1", 30, loader, { l1TtlMs: 5_000 }),
    ]);
    assert.equal(calls, 1);
    assert.deepEqual(a, { ok: true, n: 1 });
    assert.deepEqual(b, { ok: true, n: 1 });

    const hit = await cacheGet<{ ok: boolean; n: number }>("test:item:1");
    assert.deepEqual(hit, { ok: true, n: 1 });

    await cacheSet("test:item:2", { ok: true, n: 2 }, 30);
    await cacheDel("test:item:1");
    assert.equal(await cacheGet("test:item:1"), null);
    assert.deepEqual(await cacheGet("test:item:2"), { ok: true, n: 2 });

    await cacheDelPrefix("test:");
    assert.equal(await cacheGet("test:item:2"), null);
  });

  it("enforces rate limits with fallback store", async () => {
    const key = `test_rl_${Date.now()}`;
    const r1 = await redisRateLimit(key, 2, 60);
    const r2 = await redisRateLimit(key, 2, 60);
    const r3 = await redisRateLimit(key, 2, 60);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r3.ok, false);
    assert.ok(r3.retryAfter >= 1);

    await redisRateLimitReset(key);
    assert.equal((await redisRateLimit(key, 2, 60)).ok, true);
  });

  it("hashes and verifies passwords asynchronously", async () => {
    const h = await hashPasswordAsync("super-secret-pass");
    assert.equal(await verifyPasswordAsync("super-secret-pass", h), true);
    assert.equal(await verifyPasswordAsync("wrong-pass", h), false);
  });
});
