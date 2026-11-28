import { z } from "zod";

/** "+91", "+1", "+971" … */
export const dialCodeSchema = z
  .string()
  .trim()
  .regex(/^\+\d{1,4}$/, "Choose a country code");

/** National number without the country code: digits only after stripping spaces / dashes. */
export const phoneNumberSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\d{6,14}$/, "Enter a valid phone number (digits only, without the country code)"));

export const emailSchema = z.string().trim().toLowerCase().max(200, "Email is too long").email("Enter a valid email address");

/**
 * Same rule the 50cr app uses for sign-in numbers, so a number saved here is always accepted there.
 * India (+91): 10 digits starting with 6-9 (a leading 0 is dropped). Other countries: 6-14 digits, 8-15 with the code.
 * Returns the cleaned national number, or an error message.
 */
export function checkMobile(code: string | null | undefined, number: string | null | undefined): { ok: true; number: string } | { ok: false; error: string } {
  const dial = String(code ?? "").replace(/\D/g, "");
  let digits = String(number ?? "").replace(/\D/g, "");
  if (!dial) return { ok: false, error: "Choose a country code" };
  if (dial === "91") {
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (!/^[6-9]\d{9}$/.test(digits)) return { ok: false, error: "Enter a valid Indian mobile number: 10 digits starting with 6, 7, 8 or 9" };
    return { ok: true, number: digits };
  }
  digits = digits.replace(/^0+/, "");
  const total = dial.length + digits.length;
  if (digits.length < 6 || digits.length > 14 || total < 8 || total > 15) return { ok: false, error: "Enter a valid mobile number for the selected country" };
  return { ok: true, number: digits };
}

/** Full international number for display / third-party APIs. */
export const fullPhone = (code?: string | null, number?: string | null): string =>
  code && number ? `${code}${number}` : "";
