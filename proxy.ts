import { NextResponse, type NextRequest } from "next/server";
import { homeFor, readAdminToken, subadminMayAccess, traderMayAccess } from "@/lib/admin-token";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  // 1. Admin Authentication Guards
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const adminCookie = request.cookies.get("fogm_admin")?.value;
    if (!adminCookie) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname.startsWith("/api/admin") && !pathname.startsWith("/api/admin/login")) {
    const adminCookie = request.cookies.get("fogm_admin")?.value;
    if (!adminCookie) {
      return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
  }

  // 2. Sub-admins only reach their own area (partners they created + their team view), traders only the AI broadcasts.
  if ((pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) && !(subadminMayAccess(pathname) && traderMayAccess(pathname))) {
    const claims = await readAdminToken(request.cookies.get("fogm_admin")?.value);
    if ((claims?.role === "subadmin" && !subadminMayAccess(pathname)) || (claims?.role === "trader" && !traderMayAccess(pathname))) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL(homeFor(claims.role), request.url));
    }
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  applySecurityHeaders(response);
  return response;
}

function applySecurityHeaders(res: NextResponse) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.png (favicon file)
     * - public files with extensions (.svg, .png, .jpg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
