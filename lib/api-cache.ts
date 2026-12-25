/**
 * Short server cache for the heavy read APIs of the panels: Redis when it runs, process memory otherwise.
 * The key holds who is asking, so one account never gets another's answer. The client sends `x-fresh`
 * after it changed something (see lib/use-api), which skips the cache and stores the new answer.
 */
import { cacheSet, cacheWrap } from "./redis";

export const API_CACHE_PREFIX = "admin:api:";

export async function cachedRead<T>(
  req: Request,
  viewer: { id?: unknown; role?: string; email?: string },
  loader: () => Promise<T>,
  ttlSeconds = 30
): Promise<T> {
  const url = new URL(req.url);
  url.searchParams.sort();
  const who = `${viewer.role ?? "admin"}:${String(viewer.id ?? viewer.email ?? "")}`;
  const key = `${API_CACHE_PREFIX}${who}:${url.pathname}?${url.searchParams}`;
  const l1TtlMs = ttlSeconds * 1000;

  if (req.headers.get("x-fresh")) {
    const value = await loader();
    await cacheSet(key, value, ttlSeconds, l1TtlMs);
    return value;
  }
  return cacheWrap(key, ttlSeconds, loader, { l1TtlMs });
}
