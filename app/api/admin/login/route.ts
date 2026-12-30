import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { createAdminSession, authenticateAdmin } from "@/lib/admin-auth";
import { homeFor } from "@/lib/admin-token";
import { hit, reset, clientIp } from "@/lib/rate-limit";

const Body = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return fail(403, "forbidden");

  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) {
    return fail(400, "invalid_credentials", { message: "Invalid email or password format." });
  }

  const { email, password } = parsed.data;

  // Per account: 10 wrong passwords per 15 min, cleared by a successful login.
  // Per IP: a wider cap so one address can't spray many accounts.
  const ip = clientIp(req);
  const accountKey = `admin_login_${ip}_${email.toLowerCase()}`;
  let rl = await hit(`admin_login_ip_${ip}`, 50, 900);
  if (rl.ok) rl = await hit(accountKey, 10, 900);
  if (!rl.ok) {
    return fail(429, "rate_limited", {
      message: `Too many login attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} minutes.`,
      retryAfter: rl.retryAfter,
    });
  }

  const user = await authenticateAdmin(email, password);

  if (!user) {
    // Artificial delay to prevent timing brute-force
    await new Promise((r) => setTimeout(r, 600));
    return fail(401, "invalid_credentials", { message: "Invalid email or password." });
  }

  await reset(accountKey);
  await createAdminSession(user);
  return json({ ok: true, email, role: user.role, redirect: homeFor(user.role) });
}
