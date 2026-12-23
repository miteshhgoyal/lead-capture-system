import { escapeRegex } from "./partner-leads";
import { LEAD_AGE_MAX, LEAD_AGE_MIN } from "./validation/lead-client";

/** Query params that match a lead field exactly ("" / "all" = unfiltered). */
const EXACT_FIELDS = [
  "partnerSlug",
  "status",
  "country",
  "capital",
  "state",
  "experience",
  "profession",
  "source",
  "device",
  "utm_source",
] as const;

function parseAge(raw: string | null): number | null {
  if (!raw || !/^\d{1,3}$/.test(raw.trim())) return null;
  return Math.min(LEAD_AGE_MAX, Math.max(LEAD_AGE_MIN, Number(raw)));
}

/** Filters shared by the admin leads table and its CSV export, so both always return the same leads. */
export function buildAdminLeadFilter(sp: URLSearchParams): Record<string, unknown> {
  const query: Record<string, unknown> = {};

  const q = (sp.get("q") || "").trim();
  if (q) {
    const match = { $regex: escapeRegex(q), $options: "i" };
    query.$or = [{ name: match }, { phone: match }, { email: match }];
  }

  for (const field of EXACT_FIELDS) {
    const value = sp.get(field);
    if (value && value !== "all") query[field] = value;
  }

  // Both ends are inclusive: 18–25 returns ages 18 and 25 too.
  const minAge = parseAge(sp.get("minAge"));
  const maxAge = parseAge(sp.get("maxAge"));
  if (minAge !== null || maxAge !== null) {
    query.age = {
      ...(minAge !== null ? { $gte: minAge } : {}),
      ...(maxAge !== null ? { $lte: maxAge } : {}),
    };
  }

  const duplicate = sp.get("duplicate");
  if (duplicate === "yes") query.isDuplicate = true;
  else if (duplicate === "no") query.isDuplicate = { $ne: true };

  const startDate = sp.get("startDate");
  const endDate = sp.get("endDate");
  if (startDate || endDate) {
    const range: Record<string, Date> = {};
    if (startDate) range.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
    query.createdAt = range;
  }

  return query;
}
