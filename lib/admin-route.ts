/** Shared shell of the scoped admin APIs: sign-in, same-origin check for changes, scope, error answers. */
import { requireAdmin, requireStaff } from "./admin-auth";
import { getScope, type AdminScope } from "./admin-scope";
import type { AdminClaims } from "./admin-token";
import { fail, sameOrigin } from "./http";
import { AudienceError } from "./telegram/messages";

export interface ScopedCtx<P> {
  req: Request;
  sp: URLSearchParams;
  admin: AdminClaims;
  scope: AdminScope;
  params: P;
}
export function scoped<P = Record<string, never>>(handler: (c: ScopedCtx<P>) => Promise<Response>, opts: { fullAdmin?: boolean; /** Traders may use it too. */ trader?: boolean } = {}) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    if (req.method !== "GET" && !sameOrigin(req)) return fail(403, "forbidden");
    try {
      const admin = await (opts.trader ? requireStaff() : requireAdmin());
      if (opts.fullAdmin && admin.role === "subadmin") return fail(403, "forbidden");
      return await handler({ req, sp: new URL(req.url).searchParams, admin, scope: await getScope(admin), params: await ctx.params });
    } catch (e) {
      const status = (e as { status?: number })?.status;
      if (e instanceof AudienceError) return fail(e.status, e.message);
      if (status === 401 || status === 403) return fail(status, status === 401 ? "unauthorized" : "forbidden");
      console.error(`[${req.method} ${new URL(req.url).pathname}]`, e instanceof Error ? e.message : e);
      return fail(500, "Something went wrong. Please try again.");
    }
  };
}
export const isId = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{24}$/i.test(s);
