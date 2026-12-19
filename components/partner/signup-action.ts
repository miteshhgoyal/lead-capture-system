"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hit } from "@/lib/rate-limit";
import { signupPartner } from "@/lib/partner-signup";

/** Creates the partner, sets the session cookie and redirects to the portal in a single response. */
export async function partnerSignupAction(payload: Record<string, unknown>): Promise<{ error: string }> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "127.0.0.1";
  const rl = await hit(`partner_signup_${ip}`, 5, 3600);
  if (!rl.ok) return { error: "Too many sign-ups from this network. Try again later." };

  const result = await signupPartner(payload);
  if (!result.ok) return { error: result.error };
  redirect("/partner/portal");
}
