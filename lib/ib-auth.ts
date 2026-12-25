import { createHash, timingSafeEqual } from "node:crypto";
import { fail } from "./http";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Constant-time Authorization: Bearer <IB_INTEGRATION_SECRET> check. Rejects all calls when unset. */
export function requireIbIntegrationAuth(req: Request): Response | null {
  const secret = process.env.IB_INTEGRATION_SECRET?.trim() ?? "";
  if (!secret) {
    return fail(503, "IB integration secret is not configured");
  }
  const authHeader = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim() ?? "";
  if (!token) {
    return fail(401, "Unauthorized");
  }
  // Hash both sides to fixed 32-byte digests so timingSafeEqual never leaks secret length.
  if (!timingSafeEqual(sha256(token), sha256(secret))) {
    return fail(401, "Unauthorized");
  }
  return null;
}
