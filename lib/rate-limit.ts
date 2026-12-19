import { redisRateLimit } from "./redis";

export interface RateLimitResult {
  ok: boolean;
  retryAfter: number;
}

export async function hit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  try {
    return await redisRateLimit(key, limit, windowSeconds);
  } catch (err) {
    console.error("[rate-limit] Error:", err);
    return { ok: true, retryAfter: 0 };
  }
}

export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() ?? "127.0.0.1";
}
