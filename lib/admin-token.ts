import { jwtVerify } from "jose";

/** Shared by lib/admin-auth.ts (server) and proxy.ts, so it must not import next/headers or Node-only APIs. */
export type AdminRole = "superadmin" | "admin" | "subadmin" | "trader";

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
    const role = (payload.role ?? "admin") as AdminRole;
    if (!["superadmin", "admin", "subadmin", "trader"].includes(role)) return null;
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

/** A trader only has the AI broadcast parts of Messages and Analytics (the APIs below are what enforces it). */
const TRADER_PAGES = [/^\/admin\/(messages|analytics)$/, /^\/admin\/login$/];
const TRADER_APIS = [
  /^\/api\/admin\/telegram\/(broadcasts|deliveries|channels|analytics)$/,
  /^\/api\/admin\/telegram\/broadcasts\/.+$/,
  /^\/api\/admin\/telegram\/deliveries\/delete$/,
  /^\/api\/admin\/messaging\/media(\/[^/]+)?$/,
  /^\/api\/admin\/(login|logout)$/,
];

const matches = (pathname: string, pages: RegExp[], apis: RegExp[]): boolean => {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return (p.startsWith("/api/") ? apis : pages).some((re) => re.test(p));
};
export const subadminMayAccess = (pathname: string): boolean => matches(pathname, SUBADMIN_PAGES, SUBADMIN_APIS);
export const traderMayAccess = (pathname: string): boolean => matches(pathname, TRADER_PAGES, TRADER_APIS);

/** Where each role lands after signing in, and when it opens something that is not theirs. */
export const homeFor = (role: AdminRole): string => (role === "trader" ? "/admin/messages" : role === "subadmin" ? "/admin/overview" : "/admin");
