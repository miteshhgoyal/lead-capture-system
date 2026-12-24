import { jwtVerify } from "jose";

/** Shared by lib/admin-auth.ts (server) and proxy.ts, so it must not import next/headers or Node-only APIs. */
export type AdminRole = "superadmin" | "admin" | "subadmin";

export interface AdminClaims {
  email: string;
  id?: string;
  role: AdminRole;
  name?: string;
  /** Password version (first chars of the hash salt): changes on reset, which ends old sessions. */
  pv?: string;
}

export function adminKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET || "default_development_secret_32_chars_minimum_len";
  return new TextEncoder().encode(secret.padEnd(32, "0"));
}

/** Verifies the admin cookie. Tokens issued before roles existed are full admins. */
export async function readAdminToken(token: string | undefined): Promise<AdminClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, adminKey(), { algorithms: ["HS256"] });
    const role = payload.role === "subadmin" || payload.role === "superadmin" ? payload.role : "admin";
    return {
      email: (payload.email as string) || "admin@example.com",
      id: payload.sub,
      role,
      name: typeof payload.name === "string" ? payload.name : undefined,
      pv: typeof payload.pv === "string" ? payload.pv : undefined,
    };
  } catch {
    return null;
  }
}

/** Pages and APIs a sub-admin may use. Everything else in the admin console is full-admin only. */
const SUBADMIN_PAGES = [/^\/admin\/partners$/, /^\/admin\/partners\/[^/]+\/revenue$/, /^\/admin\/team$/, /^\/admin\/(overview|bynix|messages|analytics)$/, /^\/admin\/login$/];
const SUBADMIN_APIS = [
  /^\/api\/admin\/partners(\/.*)?$/,
  /^\/api\/admin\/upload$/,
  /^\/api\/admin\/team$/,
  // Each of these limits its data to the sub-admin's own tree (lib/admin-scope.ts).
  /^\/api\/admin\/(insights|bynix|messaging|tracking)(\/.*)?$/,
  /^\/api\/admin\/login$/,
  /^\/api\/admin\/logout$/,
  /^\/api\/admin\/change-password$/,
];

export function subadminMayAccess(pathname: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return (p.startsWith("/api/") ? SUBADMIN_APIS : SUBADMIN_PAGES).some((re) => re.test(p));
}
