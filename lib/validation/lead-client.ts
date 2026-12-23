export const CAPITAL_OPTIONS = [
  "Up to ₹1,00,000",
  "₹1L–₹5L",
  "₹5L–₹10L",
  "₹10L+",
  "Just starting / not yet",
] as const;

export const PROFESSION_OPTIONS = [
  "Student",
  "Salaried",
  "Business",
  "Self-employed",
  "Homemaker",
  "Retired",
  "Other",
] as const;

/** Accepted lead age range (inclusive). */
export const LEAD_AGE_MIN = 18;
export const LEAD_AGE_MAX = 80;

export const EXPERIENCE_OPTIONS = ["Beginner", "Intermediate", "Above intermediate"] as const;

/** Indian states and union territories, for the searchable State field. */
export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
] as const;

/** Stored as the state for leads from outside India. */
export const OUTSIDE_INDIA = "Outside India";

export interface LeadClientPayload {
  name: string;
  countryCode: string;
  phone: string;
  capital: string;
  email: string;
  age: number;
  profession: string;
  country: string;
  state: string;
  experience: string;
  hp_company?: string;
  partnerSlug?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  landingUrl?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Lightweight zero-dependency client validator matching LeadFormSchema's field rules
 * so public landing pages never ship the 30 KB gzip Zod runtime to visitors.
 * Server /api/leads continues running authoritative LeadFormSchema validation.
 */
export function validateLeadClient(
  input: LeadClientPayload,
  options?: { availableStates?: readonly string[] }
): { ok: true; data: LeadClientPayload } | { ok: false; fieldErrors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const phone = input.phone.trim();
  const email = input.email.trim().toLowerCase();
  const country = (input.country || "India").trim();
  const age = Number.isFinite(input.age) ? Math.trunc(input.age) : NaN;

  if (name.length < 2) errors.name = "Name must be at least 2 characters";
  else if (name.length > 100) errors.name = "Name is too long";

  if (phone.length < 6) errors.phone = "Please enter a valid phone number";
  else if (phone.length > 20) errors.phone = "Phone number is too long";

  if (!(CAPITAL_OPTIONS as readonly string[]).includes(input.capital)) errors.capital = "Please select a capital range";
  if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid Gmail / Email address";
  if (!Number.isInteger(age) || age < 18) errors.age = "Must be at least 18 years old";
  else if (age > 80) errors.age = "Must be 80 or younger";

  if (!(PROFESSION_OPTIONS as readonly string[]).includes(input.profession)) {
    errors.profession = "Please select your profession";
  }
  if (country.length < 2) errors.country = "Please select a country";

  const rawState = (input.state || "").trim();
  let state = "";
  if (options?.availableStates !== undefined) {
    if (options.availableStates.length > 0) {
      const matched = options.availableStates.find((s) => s.toLowerCase() === rawState.toLowerCase());
      if (!matched) errors.state = "Please select your state";
      else state = matched;
    } else {
      state = country === "India" ? "" : OUTSIDE_INDIA;
    }
  } else if (country === "India") {
    const matched = (INDIAN_STATES as readonly string[]).find((s) => s.toLowerCase() === rawState.toLowerCase());
    if (!matched) errors.state = "Please select your state";
    else state = matched;
  } else {
    state = rawState || OUTSIDE_INDIA;
  }

  if (!(EXPERIENCE_OPTIONS as readonly string[]).includes(input.experience)) errors.experience = "Please select your trading experience";

  if (Object.keys(errors).length > 0) {
    return { ok: false, fieldErrors: errors };
  }

  return {
    ok: true,
    data: { ...input, name, phone, email, country, age, state },
  };
}
