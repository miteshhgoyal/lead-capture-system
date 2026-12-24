import { cookies } from "next/headers";
import { SignJWT } from "jose";
import { scrypt, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { dbConnect } from "./db";
import { AdminUser } from "./models/AdminUser";
import { fail } from "./http";
import { cacheDel, cacheWrap } from "./redis";
import { adminKey, readAdminToken, type AdminClaims, type AdminRole } from "./admin-token";

export type { AdminClaims, AdminRole };
export const isSubadmin = (a: { role?: AdminRole }) => a.role === "subadmin";
/** Accounts the admin creates: they live in the database only and are re-checked on every request. */
const isMember = (role?: string) => role === "subadmin" || role === "trader";
export const adminUserCacheKey = (id: string) => `admin:user:${id}`;

const scryptAsync = promisify(scrypt);

export const ADMIN_COOKIE = "fogm_admin";
const MAX_AGE = 60 * 60 * 24; // 24 hours

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const [salt, key] = combinedHash.split(":");
    if (!salt || !key) return false;
    const derivedKey = scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(key, "hex");
    return timingSafeEqual(derivedKey, keyBuf);
  } catch {
    return false;
  }
}

export async function verifyPasswordAsync(password: string, combinedHash: string): Promise<boolean> {
  try {
    const [salt, key] = combinedHash.split(":");
    if (!salt || !key) return false;
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    const keyBuf = Buffer.from(key, "hex");
    return timingSafeEqual(derivedKey, keyBuf);
  } catch {
    return false;
  }
}

export async function createAdminSession(payload: { email: string; id?: string; role?: AdminRole; name?: string; pv?: string }): Promise<void> {
  const token = await new SignJWT({ email: payload.email, role: payload.role ?? "admin", name: payload.name ?? "", pv: payload.pv ?? "" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id || "admin")
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(adminKey());

  const cookieJar = await cookies();
  cookieJar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearAdminSession(): Promise<void> {
  const cookieJar = await cookies();
  cookieJar.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Anyone signed in to the admin console, whatever their role. Sub-admins and traders are re-checked against the DB
 * (cached 30 s) so a deactivated or deleted account loses access right away instead of when the cookie expires.
 * Traders are included: use this only where a trader may be, and requireAdmin() everywhere else.
 */
export async function requireStaff(): Promise<AdminClaims> {
  const cookieJar = await cookies();
  const claims = await readAdminToken(cookieJar.get(ADMIN_COOKIE)?.value);
  if (!claims) throw Object.assign(new Error("unauthorized"), { status: 401 });
  if (isMember(claims.role)) {
    const state = await cacheWrap<{ active: boolean; pv: string }>(adminUserCacheKey(String(claims.id)), 30, async () => {
      await dbConnect();
      const u = await AdminUser.findById(claims.id).select("isActive role passwordHash").lean().catch(() => null);
      return { active: Boolean(u && u.isActive !== false && u.role === claims.role), pv: (u?.passwordHash ?? "").slice(0, 16) };
    });
    // A password reset changes pv, so sessions signed with the old password stop working.
    if (!state.active || state.pv !== claims.pv) throw Object.assign(new Error("unauthorized"), { status: 401 });
  }
  return claims;
}

/** Admins and sub-admins. Traders get 403, so everything outside the AI broadcasts is closed to them by default. */
export async function requireAdmin(): Promise<AdminClaims> {
  const a = await requireStaff();
  if (a.role === "trader") throw Object.assign(new Error("forbidden"), { status: 403 });
  return a;
}

/** Full admins only (superadmin / admin). Sub-admins get 403. */
export async function requireFullAdmin(): Promise<AdminClaims> {
  const a = await requireAdmin();
  if (a.role === "subadmin") throw Object.assign(new Error("forbidden"), { status: 403 });
  return a;
}

export async function invalidateAdminUser(id: string): Promise<void> {
  await cacheDel(adminUserCacheKey(id));
}

/** The AI broadcast area: full admins and traders. */
export async function broadcasterOr401(): Promise<AdminClaims | Response> {
  try {
    const a = await requireStaff();
    return a.role === "subadmin" ? fail(403, "forbidden") : a;
  } catch (e) {
    const err = e as { status?: number; message?: string };
    return fail(err.status ?? 401, err.message ?? "unauthorized");
  }
}

export async function adminOr401(): Promise<AdminClaims | Response> {
  try {
    return await requireAdmin();
  } catch (e) {
    const err = e as { status?: number; message?: string };
    return fail(err.status ?? 401, err.message ?? "unauthorized");
  }
}

/** Returns the session claims for valid credentials, otherwise null. */
export async function authenticateAdmin(emailInput: string, passwordInput: string): Promise<AdminClaims | null> {
  const email = emailInput.trim().toLowerCase();
  const pass = passwordInput.trim();

  // 1. DB admin / sub-admin
  try {
    await dbConnect();
    const adminUser = await AdminUser.findOne({ email }).lean();
    if (adminUser && adminUser.passwordHash) {
      const match = await verifyPasswordAsync(pass, adminUser.passwordHash);
      if (match) {
        if (adminUser.isActive === false) return null;
        void AdminUser.updateOne({ _id: adminUser._id }, { $set: { lastLoginAt: new Date() } }).catch(() => {});
        return { email, id: String(adminUser._id), role: adminUser.role ?? "admin", name: adminUser.name, pv: adminUser.passwordHash.slice(0, 16) };
      }
      // Their email never falls through to the ENV super-admin check.
      if (isMember(adminUser.role)) return null;
    }
  } catch (err) {
    console.error("[auth] DB check error:", err);
  }

  // 2. ENV super-admin
  const envEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const envPass = (process.env.ADMIN_PASSWORD || "").trim();
  if (envEmail && envPass && email === envEmail && pass === envPass) {
    return { email, id: "admin", role: "superadmin", name: "Admin" };
  }

  return null;
}
