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

/** Full international number for display / third-party APIs. */
export const fullPhone = (code?: string | null, number?: string | null): string =>
  code && number ? `${code}${number}` : "";
