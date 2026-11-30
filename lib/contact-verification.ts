/**
 * Whether a partner's phone / email must be confirmed with an otp.com code (Admin → Settings toggles),
 * and whether the values on file are the confirmed ones.
 */
import { getSettings } from "@/lib/settings";
import { fullPhone } from "@/lib/validation/contact";
import type { IPartner } from "@/lib/models/Partner";

export async function verificationPolicy(): Promise<{ phone: boolean; email: boolean }> {
  const s = await getSettings();
  return { phone: s.partnerVerifyPhone === true, email: s.partnerVerifyEmail === true };
}

type ContactFields = Pick<IPartner, "email" | "phoneCountryCode" | "phoneNumber" | "phoneVerifiedValue" | "emailVerifiedValue">;

export const phoneVerified = (p: ContactFields) => {
  const full = fullPhone(p.phoneCountryCode, p.phoneNumber);
  return !!full && p.phoneVerifiedValue === full;
};
export const emailVerified = (p: ContactFields) => !!p.email && p.emailVerifiedValue === p.email.toLowerCase();
