/**
 * Bynix Club account opening for partners (onboarding step 2).
 *
 * Today: redirect mode. The partner is sent to the nearest sign-up link above them (their
 * sub-admin's, else the parent's, else the admin's: see lib/bynix-links.ts), and confirms in the portal once the account exists.
 *
 * Later: API mode. When BYNIX_API_URL and BYNIX_API_KEY are set, `openBynixAccount`
 * is the single place to call the Bynix API with the partner's saved name, email and
 * phone. The route, the stored state (Partner.bynix) and the UI already handle both
 * modes, so switching only means filling in `openViaApi` below.
 */
import { bynixLinkFor } from "@/lib/bynix-links";
import { fullPhone } from "@/lib/validation/contact";
import type { IPartner } from "@/lib/models/Partner";

export type BynixOpenResult =
  | { ok: true; mode: "redirect"; url: string; /** Whose link it is: "admin" or a sub-admin id. */ owner: string }
  | { ok: true; mode: "api"; externalId: string }
  | { ok: false; status: number; error: string };

export function bynixApiConfigured(): boolean {
  return !!(process.env.BYNIX_API_URL?.trim() && process.env.BYNIX_API_KEY?.trim());
}

/** What the partner still has to fill in before an account can be opened for them. */
export function missingBynixDetails(p: Pick<IPartner, "name" | "email" | "phoneCountryCode" | "phoneNumber">): string[] {
  const missing: string[] = [];
  if (!p.name?.trim()) missing.push("name");
  if (!p.email?.trim()) missing.push("email");
  if (!p.phoneCountryCode || !p.phoneNumber) missing.push("phone");
  return missing;
}

/** The applicant payload the API call will send (kept here so redirect and API mode agree on it). */
export function bynixApplicant(p: Pick<IPartner, "name" | "email" | "phoneCountryCode" | "phoneNumber">) {
  return {
    name: p.name.trim(),
    email: (p.email ?? "").trim(),
    phoneCountryCode: p.phoneCountryCode ?? "",
    phoneNumber: p.phoneNumber ?? "",
    phone: fullPhone(p.phoneCountryCode, p.phoneNumber),
  };
}

async function openViaApi(p: IPartner): Promise<BynixOpenResult> {
  // Not live yet: the Bynix API contract is pending. Wire the request here, e.g.
  //   const res = await fetch(`${process.env.BYNIX_API_URL}/accounts`, {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.BYNIX_API_KEY}` },
  //     body: JSON.stringify(bynixApplicant(p)),
  //   });
  void bynixApplicant(p);
  return { ok: false, status: 501, error: "Automatic Bynix account opening is not available yet." };
}

export async function openBynixAccount(p: IPartner): Promise<BynixOpenResult> {
  const missing = missingBynixDetails(p);
  if (missing.length) {
    return { ok: false, status: 400, error: `Add your ${missing.join(", ")} first (Dashboard → Your contact details).` };
  }
  if (bynixApiConfigured()) return openViaApi(p);

  // Their sub-admin's own link, else the one above, else the admin's.
  const link = await bynixLinkFor(p.createdByAdminId);
  if (!link) return { ok: false, status: 503, error: "The Bynix sign-up link has not been set up yet. Please contact the admin." };
  return { ok: true, mode: "redirect", url: link.url, owner: link.owner };
}
