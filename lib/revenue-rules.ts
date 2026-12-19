import { dbConnect } from "./db";
import { RevenueRule } from "./models/RevenueRule";
import { cacheDel, cacheDelPrefix, cacheWrap } from "./redis";

export interface RevenueRules {
  useDateWindow: boolean;
  startDate: string | null;
  endDate: string | null;
  afterLeadOnly: boolean;
}

export const DEFAULT_RULES: RevenueRules = { useDateWindow: false, startDate: null, endDate: null, afterLeadOnly: false };

const g = globalThis as unknown as { _revRules?: { at: number; v: RevenueRules }; _revCache?: Map<string, unknown>; _payRowsCache?: unknown };
const CACHE_MS = 30_000;

const validDate = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export async function getRevenueRules(): Promise<RevenueRules> {
  const hit = g._revRules;
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.v;
  const v = await cacheWrap(
    "revenue:rules",
    60,
    async () => {
      await dbConnect();
      const doc = await RevenueRule.findOne({ key: "main" }).lean();
      return doc
        ? { useDateWindow: !!doc.useDateWindow, startDate: validDate(doc.startDate), endDate: validDate(doc.endDate), afterLeadOnly: !!doc.afterLeadOnly }
        : DEFAULT_RULES;
    },
    { l1TtlMs: CACHE_MS }
  );
  g._revRules = { at: Date.now(), v };
  return v;
}

export async function saveRevenueRules(input: Partial<RevenueRules>): Promise<RevenueRules> {
  const v: RevenueRules = {
    useDateWindow: !!input.useDateWindow,
    startDate: validDate(input.startDate),
    endDate: validDate(input.endDate),
    afterLeadOnly: !!input.afterLeadOnly,
  };
  if (v.startDate && v.endDate && v.startDate > v.endDate) throw new Error("Start date must be before end date");
  await dbConnect();
  await RevenueRule.updateOne({ key: "main" }, { $set: v }, { upsert: true });
  // Drop every revenue cache so new numbers show at once.
  g._revRules = { at: Date.now(), v };
  g._revCache?.clear();
  g._payRowsCache = undefined;
  await Promise.all([
    cacheDel("revenue:rules", "revenue:payments:all", "revenue:partners:all"),
    cacheDelPrefix("revenue:partner"),
  ]);
  return v;
}

/** Does a payment count under the rules? `leadAt` = when the lead came into our pool from a partner. */
export function paymentCounts(paidAt: Date | string | null, leadAt: Date | string | null | undefined, r: RevenueRules): boolean {
  const t = paidAt ? new Date(paidAt).getTime() : NaN;
  if (r.useDateWindow && (r.startDate || r.endDate)) {
    if (Number.isNaN(t)) return false;
    if (r.startDate && t < new Date(`${r.startDate}T00:00:00.000+05:30`).getTime()) return false;
    if (r.endDate && t > new Date(`${r.endDate}T23:59:59.999+05:30`).getTime()) return false;
  }
  if (r.afterLeadOnly) {
    if (Number.isNaN(t) || !leadAt) return false;
    if (t < new Date(leadAt).getTime()) return false;
  }
  return true;
}

export function describeRules(r: RevenueRules): string {
  const parts: string[] = [];
  if (r.useDateWindow && (r.startDate || r.endDate)) parts.push(`payments dated ${r.startDate ?? "beginning"} → ${r.endDate ?? "no end"}`);
  if (r.afterLeadOnly) parts.push("only payments made after the lead joined via the partner");
  return parts.length ? `Counting ${parts.join(" and ")}.` : "Counting all payments (no rules on).";
}
