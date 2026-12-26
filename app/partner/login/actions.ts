"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db";
import { hit } from "@/lib/rate-limit";
import { Partner, type IPartner } from "@/lib/models/Partner";
import { verifyPasswordAsync } from "@/lib/admin-auth";
import { createPartnerSession, primePartnerSessionCache } from "@/lib/partner-auth";

export interface PartnerLoginState {
  error: string;
  loginId: string;
}

// A real-looking hash so unknown login IDs cost the same time as wrong passwords.
const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

/**
 * Sign-in as a Server Action: the session cookie is set and the redirect to the portal is
 * returned in the SAME response, so the router never renders a stale (signed-out) portal
 * and bounces back to the login form. One round trip instead of two.
 */
export async function partnerLoginAction(_prev: PartnerLoginState, formData: FormData): Promise<PartnerLoginState> {
  const loginId = String(formData.get("loginId") ?? "").trim().toLowerCase().slice(0, 100);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  if (!loginId || !password) return { error: "Enter your login ID and password.", loginId };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "127.0.0.1";

  const [rl] = await Promise.all([hit(`partner_login_${ip}_${loginId}`, 8, 900), dbConnect()]);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} minutes.`, loginId };

  const partner = await Partner.findOne({ loginId }).select("+passwordHash").lean<IPartner | null>();
  const ok = await verifyPasswordAsync(password, partner?.passwordHash ?? DUMMY_HASH);
  if (!partner || !partner.passwordHash || !ok) {
    await new Promise((r) => setTimeout(r, 300));
    return { error: "Invalid login ID or password.", loginId };
  }
  if (!partner.isActive) return { error: "This partner account is inactive. Please contact the admin.", loginId };

  await Promise.all([createPartnerSession(partner), primePartnerSessionCache(partner)]);
  redirect(partner.mustChangePassword ? "/partner/change-password" : "/partner/portal");
}
