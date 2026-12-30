import Redis from "ioredis";

const DEFAULT_REDIS_URL = "redis://localhost:6379";
const COOLDOWN_MS = 15_000;
const MAX_L1_ENTRIES = 1000;

interface L1Entry {
  expiresAt: number;
  value: unknown;
}

interface RedisState {
  client: Redis | null;
  connecting: Promise<Redis | null> | null;
  downUntil: number;
  l1: Map<string, L1Entry>;
  inflight: Map<string, Promise<unknown>>;
  rlFallback: Map<string, { count: number; resetAt: number }>;
}

const g = globalThis as unknown as { _redisState?: RedisState };
const state: RedisState = (g._redisState ??= {
  client: null,
  connecting: null,
  downUntil: 0,
  l1: new Map(),
  inflight: new Map(),
  rlFallback: new Map(),
});

function resolvedUrl(): string | null {
  const raw = process.env.REDIS_URL?.trim();
  if (raw === "off" || raw === "false" || raw === "disabled") return null;
  if (!raw && process.env.NODE_ENV === "test") return null;
  return raw || DEFAULT_REDIS_URL;
}

function setL1(key: string, value: unknown, l1TtlMs: number): void {
  if (l1TtlMs <= 0) return;
  if (state.l1.size >= MAX_L1_ENTRIES) {
    const firstKey = state.l1.keys().next().value;
    if (firstKey !== undefined) state.l1.delete(firstKey);
  }
  state.l1.set(key, { expiresAt: Date.now() + l1TtlMs, value });
}

function getL1<T>(key: string): { hit: true; value: T } | { hit: false } {
  const entry = state.l1.get(key);
  if (!entry) return { hit: false };
  if (entry.expiresAt <= Date.now()) {
    state.l1.delete(key);
    return { hit: false };
  }
  return { hit: true, value: entry.value as T };
}

export async function getRedis(): Promise<Redis | null> {
  const url = resolvedUrl();
  if (!url) return null;
  if (Date.now() < state.downUntil) return null;
  if (state.client && state.client.status === "ready") return state.client;
  if (state.connecting) return state.connecting;

  state.connecting = (async () => {
    try {
      if (state.client) {
        try {
          state.client.disconnect();
        } catch {
          /* ignore */
        }
        state.client = null;
      }
      const client = new Redis(url, {
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 400,
        commandTimeout: 500,
        retryStrategy: () => null,
      });
      client.on("error", () => {
        state.downUntil = Date.now() + COOLDOWN_MS;
      });
      client.on("end", () => {
        if (state.client === client) state.client = null;
      });
      await client.connect();
      state.client = client;
      state.downUntil = 0;
      return client;
    } catch {
      state.downUntil = Date.now() + COOLDOWN_MS;
      state.client = null;
      return null;
    } finally {
      state.connecting = null;
    }
  })();

  return state.connecting;
}

export async function cacheGet<T>(key: string, l1TtlMs = 5_000): Promise<T | null> {
  const l1Hit = getL1<T>(key);
  if (l1Hit.hit) return l1Hit.value;

  const redis = await getRedis();
  if (!redis) return null;

  try {
    const raw = await redis.get(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as T;
    setL1(key, parsed, l1TtlMs);
    return parsed;
  } catch {
    state.downUntil = Date.now() + COOLDOWN_MS;
    return null;
  }
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number,
  l1TtlMs = Math.min(ttlSeconds * 1000, 10_000)
): Promise<void> {
  setL1(key, value, l1TtlMs);
  const redis = await getRedis();
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), "EX", Math.max(1, Math.trunc(ttlSeconds)));
  } catch {
    state.downUntil = Date.now() + COOLDOWN_MS;
  }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  const clean = keys.filter(Boolean);
  if (!clean.length) return;
  for (const k of clean) state.l1.delete(k);
  const redis = await getRedis();
  if (!redis) return;
  try {
    await redis.del(...clean);
  } catch {
    state.downUntil = Date.now() + COOLDOWN_MS;
  }
}

export async function cacheDelPrefix(prefix: string): Promise<void> {
  for (const k of state.l1.keys()) {
    if (k.startsWith(prefix)) state.l1.delete(k);
  }
  const redis = await getRedis();
  if (!redis) return;
  try {
    let cursor = "0";
    do {
      const [next, keys] = await redis.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 100);
      cursor = next;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== "0");
  } catch {
    state.downUntil = Date.now() + COOLDOWN_MS;
  }
}

/**
 * Two-tier cache (L1 process memory + L2 Redis) with in-flight request deduplication.
 */
export async function cacheWrap<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  opts?: { l1TtlMs?: number; shouldCache?: (v: T) => boolean }
): Promise<T> {
  const l1TtlMs = opts?.l1TtlMs ?? Math.min(ttlSeconds * 1000, 10_000);
  const l1Hit = getL1<T>(key);
  if (l1Hit.hit) return l1Hit.value;

  const existing = state.inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const p = (async () => {
    const redisHit = await cacheGet<T>(key, l1TtlMs);
    if (redisHit !== null) return redisHit;

    const val = await loader();
    if (!opts?.shouldCache || opts.shouldCache(val)) {
      await cacheSet(key, val, ttlSeconds, l1TtlMs);
    }
    return val;
  })();

  state.inflight.set(key, p);
  try {
    return await p;
  } finally {
    if (state.inflight.get(key) === p) state.inflight.delete(key);
  }
}

function memoryRateLimit(key: string, limit: number, windowSeconds: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (state.rlFallback.size > 2000) {
    for (const [k, v] of state.rlFallback.entries()) {
      if (v.resetAt <= now) state.rlFallback.delete(k);
    }
  }
  const cur = state.rlFallback.get(key);
  if (!cur || cur.resetAt <= now) {
    state.rlFallback.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfter: windowSeconds };
  }
  cur.count += 1;
  return {
    ok: cur.count <= limit,
    retryAfter: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
  };
}

export async function redisRateLimitReset(key: string): Promise<void> {
  state.rlFallback.delete(key);
  await cacheDel(`rl:${key}`);
}

export async function redisRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ ok: boolean; retryAfter: number }> {
  const redis = await getRedis();
  if (!redis) return memoryRateLimit(key, limit, windowSeconds);

  const rKey = `rl:${key}`;
  try {
    const count = await redis.incr(rKey);
    let ttl = -1;
    if (count === 1) {
      await redis.expire(rKey, windowSeconds);
      ttl = windowSeconds;
    } else {
      ttl = await redis.ttl(rKey);
      if (ttl < 0) {
        await redis.expire(rKey, windowSeconds);
        ttl = windowSeconds;
      }
    }
    return {
      ok: count <= limit,
      retryAfter: Math.max(1, ttl || windowSeconds),
    };
  } catch {
    state.downUntil = Date.now() + COOLDOWN_MS;
    return memoryRateLimit(key, limit, windowSeconds);
  }
}
