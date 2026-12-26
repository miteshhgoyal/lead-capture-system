import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { dbConnect } from "./db";
import { Partner, type IPartner } from "./models/Partner";
import { fail } from "./http";
import { cacheDel, cacheSet, cacheWrap } from "./redis";

export const PARTNER_COOKIE = "fogm_partner";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const AUDIENCE = "partner-portal";
const SESSION_CACHE_TTL_SEC = 60;

/** Separate key from the admin one, so a partner token can never be replayed as an admin token. */
function partnerKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET || "default_development_secret_32_chars_minimum_len";
  return new TextEncoder().encode(`${secret}:partner`.padEnd(32, "0"));
}

/** First chars of the scrypt salt: changes whenever the password changes, which kills old sessions. */
const pwVersion = (hash?: string) => (hash ?? "").slice(0, 16);

export const partnerSessionKey = (id: unknown) => `partner:session:${String(id)}`;
/** Cached dashboard lead stats for one partner (dropped whenever that partner gets a lead). */
export const partnerDashKey = (id: unknown) => `partner:dash:${String(id)}`;

export async function invalidatePartnerCache(partnerId: unknown, slug?: string): Promise<void> {
  const keys = [partnerSessionKey(partnerId)];
  if (slug) keys.push(`partner:page:${slug.toLowerCase().trim()}`);
  await cacheDel(...keys);
}

export async function primePartnerSessionCache(partner: IPartner): Promise<void> {
  await cacheSet(partnerSessionKey(partner._id), partner, SESSION_CACHE_TTL_SEC, 15_000);
}

export async function createPartnerSession(partner: { _id: unknown; passwordHash?: string }): Promise<void> {
  const token = await new SignJWT({ pv: pwVersion(partner.passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(partner._id))
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(partnerKey());

  const jar = await cookies();
  jar.set(PARTNER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearPartnerSession(): Promise<void> {
  const jar = await cookies();
  jar.set(PARTNER_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

/**
 * The signed-in partner, including one who still has to change the default password. Only the sign-in
 * and change-password screens use this: everything else goes through getPartnerSession().
 * Deduplicated per request via React `cache()` and backed by L1 + Redis cache (invalidated
 * immediately on password/profile/status changes).
 */
export const getSignedInPartner = cache(async (): Promise<IPartner | null> => {
  const token = (await cookies()).get(PARTNER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, partnerKey(), { algorithms: ["HS256"], audience: AUDIENCE });
    if (!payload.sub) return null;

    const partner = await cacheWrap<IPartner | null>(
      partnerSessionKey(payload.sub),
      SESSION_CACHE_TTL_SEC,
      async () => {
        await dbConnect();
        return Partner.findById(payload.sub).select("+passwordHash").lean<IPartner | null>();
      },
      { l1TtlMs: 10_000, shouldCache: (v) => Boolean(v && v.isActive && v.passwordHash) }
    );

    if (!partner || !partner.isActive || !partner.passwordHash) return null;
    if (pwVersion(partner.passwordHash) !== payload.pv) return null;
    return revivePartner(partner);
  } catch {
    return null;
  }
});

/**
 * A partner read back from Redis is plain JSON: Dates are strings and _id is a string. Re-cast it
 * through the schema so callers get real Date / ObjectId values (e.g. `bynix.requestedAt.toISOString()`
 * and aggregate `$match` on partnerId both rely on that).
 */
function revivePartner(raw: IPartner): IPartner {
  if (raw.createdAt instanceof Date && typeof raw._id === "object") return raw;
  try {
    return Partner.hydrate(raw).toObject() as IPartner;
  } catch {
    return raw;
  }
}

/** The partner who may use the portal, or null. A default password that was never changed counts as null. */
export async function getPartnerSession(): Promise<IPartner | null> {
  const partner = await getSignedInPartner();
  return partner?.mustChangePassword ? null : partner;
}

export async function partnerOr401(): Promise<IPartner | Response> {
  return (await getPartnerSession()) ?? fail(401, "unauthorized");
}
