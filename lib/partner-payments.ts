import { dbConnect } from "./db";
import { Lead } from "./models/Lead";
import { Partner } from "./models/Partner";
import { fetchTxns, ownedBy, ownersOf, partnerLeadMatch, phoneForms, phoneKey, shareOf, type PaidInfo, type PartnerRevenue } from "./partner-revenue";
import { isSalesDbConfigured } from "./sales-db";
import { getRevenueRules, paymentCounts } from "./revenue-rules";
import { cacheDel, cacheWrap } from "./redis";

/** A partner's share changed: their payments were cached with the old percentage. */
export async function forgetPayments(partnerId: unknown): Promise<void> {
  g._payRowsCache = undefined;
  await cacheDel("revenue:payments:all", `revenue:partner_payments:${String(partnerId)}`);
}

/** One payment from the Sales CRM, tied to the partner lead it came from. Admin-only (unmasked contact details). */
export interface PaymentRow {
  /** Unique row id: transaction + partner. */
  id: string;
  txnId: string;
  source: "payments" | "webhook";
  kind: string;
  product: string;
  amount: number;
  paidAt: string | null;
  partnerId: string;
  partnerName: string;
  partnerSlug: string;
  partnerActive: boolean;
  sharePercent: number;
  /** The partner's share of this payment. */
  share: number;
  leadId: string;
  leadName: string;
  leadPhone: string;
  leadEmail: string;
  leadCreatedAt: string;
  /** The same phone number is also a lead of another partner (the payment is listed under each). */
  shared: boolean;
  /** This partner brought the person first (first-partner rule): the payment counts toward this partner's revenue. */
  owner: boolean;
}

export interface PaymentsDataset {
  available: boolean;
  reason?: "not_configured" | "unreachable";
  rows: PaymentRow[];
  partners: { id: string; name: string; slug: string }[];
}

const CACHE_MS = 60_000;
const g = globalThis as unknown as { _payRowsCache?: { at: number; v: PaymentsDataset } };

/**
 * Every payment that came from a partner's lead: partner leads are read once, the Sales CRM is queried once
 * (read-only `find`), and each transaction is joined to the lead with the same last-10-digit phone.
 * Cached for a minute; `fresh` skips the cache.
 */
export async function getPartnerPayments(fresh = false): Promise<PaymentsDataset> {
  if (!isSalesDbConfigured()) return { available: false, reason: "not_configured", rows: [], partners: [] };
  if (fresh) {
    g._payRowsCache = undefined;
    await cacheDel("revenue:payments:all");
  }
  const hit = g._payRowsCache;
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.v;

  const value = await cacheWrap<PaymentsDataset>(
    "revenue:payments:all",
    60,
    async () => {
      try {
        await dbConnect();
        const partners = await Partner.find({}).select("name slug isActive sharePercent").sort({ name: 1 }).lean();
        const byId = new Map(partners.map((p) => [String(p._id), p]));
        const bySlug = new Map(partners.map((p) => [p.slug, p]));

        const leads = await Lead.find({ $or: [{ partnerId: { $ne: null } }, { partnerSlug: { $nin: ["", null] } }] })
          .select("name phone email partnerId partnerSlug createdAt")
          .sort({ createdAt: 1 })
          .lean();

        // phone key -> one lead per partner (the earliest sign-up)
        type L = { id: string; name: string; phone: string; email: string; createdAt: Date };
        const byKey = new Map<string, Map<string, L>>();
        const phones: string[] = [];
        for (const l of leads) {
          const key = phoneKey(l.phone);
          const partner = (l.partnerId && byId.get(String(l.partnerId))) || bySlug.get(l.partnerSlug);
          if (!key || !partner) continue;
          let per = byKey.get(key);
          if (!per) {
            per = new Map();
            byKey.set(key, per);
            phones.push(String(l.phone));
          }
          const pid = String(partner._id);
          if (!per.has(pid)) per.set(pid, { id: String(l._id), name: l.name, phone: l.phone, email: l.email, createdAt: l.createdAt });
        }

        const [txns, rules] = await Promise.all([
          byKey.size ? fetchTxns(new Set(byKey.keys()), phoneForms(phones)) : Promise.resolve([]),
          getRevenueRules(),
        ]);
        const rows: PaymentRow[] = [];
        for (const t of txns) {
          const per = byKey.get(t.key10);
          if (!per) continue;
          const ownerId = per.keys().next().value as string; // earliest partner lead for this phone
          const ownerLeadAt = per.get(ownerId)!.createdAt;
          if (!paymentCounts(t.paidAt, ownerLeadAt, rules)) continue;
          for (const [pid, lead] of per) {
            const p = byId.get(pid)!;
            const sharePercent = p.sharePercent ?? 0;
            rows.push({
              id: `${t.id}:${pid}`,
              txnId: t.id,
              source: t.source,
              kind: t.kind,
              product: t.product,
              amount: t.amount,
              paidAt: t.paidAt ? new Date(t.paidAt).toISOString() : null,
              partnerId: pid,
              partnerName: p.name,
              partnerSlug: p.slug,
              partnerActive: p.isActive,
              sharePercent,
              share: shareOf(t.amount, sharePercent),
              leadId: lead.id,
              leadName: lead.name,
              leadPhone: lead.phone,
              leadEmail: lead.email,
              leadCreatedAt: lead.createdAt.toISOString(),
              shared: per.size > 1,
              owner: pid === ownerId,
            });
          }
        }
        return {
          available: true,
          rows,
          partners: partners.map((p) => ({ id: String(p._id), name: p.name, slug: p.slug })),
        };
      } catch (e) {
        console.error("[partner-payments] Sales DB read failed:", e);
        return { available: false, reason: "unreachable", rows: [], partners: [] };
      }
    },
    { l1TtlMs: 15_000, shouldCache: (v) => v.available }
  );

  if (value.available) g._payRowsCache = { at: Date.now(), v: value };
  return value;
}

const EMPTY_REV: PartnerRevenue = {
  available: true,
  totalRevenue: 0,
  transactions: 0,
  payingCustomers: 0,
  byPhone: {},
  payingLeadIds: [],
};

/**
 * Scoped payment + revenue lookup for ONE partner only (never scans other partners' leads or CRM rows).
 */
export async function getSinglePartnerPayments(partner: {
  _id: unknown;
  slug: string;
  name: string;
  isActive: boolean;
  sharePercent?: number;
}): Promise<{ available: boolean; reason?: "not_configured" | "unreachable"; revenue: PartnerRevenue; rows: PaymentRow[] }> {
  if (!isSalesDbConfigured()) {
    return { available: false, reason: "not_configured", revenue: { ...EMPTY_REV, available: false, reason: "not_configured" }, rows: [] };
  }

  const pid = String(partner._id);
  return cacheWrap(
    `revenue:partner_payments:${pid}`,
    60,
    async () => {
      try {
        await dbConnect();
        const leads = await Lead.find(partnerLeadMatch(partner) as never)
          .select("name phone email createdAt")
          .sort({ createdAt: 1 })
          .lean();
        if (!leads.length) return { available: true, revenue: EMPTY_REV, rows: [] };

        const all = leads
          .map((l) => ({
            id: String(l._id),
            key: phoneKey(l.phone),
            name: l.name,
            phone: String(l.phone),
            email: l.email,
            createdAt: l.createdAt,
          }))
          .filter((l) => l.key);

        if (!all.length) return { available: true, revenue: EMPTY_REV, rows: [] };

        const owners = await ownersOf(all.map((l) => l.phone));
        const mine = all.filter((l) => ownedBy(owners.get(l.key), partner));
        if (!mine.length) return { available: true, revenue: EMPTY_REV, rows: [] };

        const earliestByKey = new Map<string, (typeof mine)[number]>();
        for (const l of mine) {
          if (!earliestByKey.has(l.key)) earliestByKey.set(l.key, l);
        }

        const keys = new Set(earliestByKey.keys());
        const [txns, rules] = await Promise.all([
          fetchTxns(keys, phoneForms(mine.map((l) => l.phone))),
          getRevenueRules(),
        ]);

        const sharePercent = partner.sharePercent ?? 0;
        const rows: PaymentRow[] = [];
        const byPhone: Record<string, PaidInfo> = {};
        let totalRevenue = 0;
        let transactions = 0;

        for (const t of txns) {
          const ownerInfo = owners.get(t.key10);
          const lead = earliestByKey.get(t.key10);
          if (!lead || !paymentCounts(t.paidAt, ownerInfo?.createdAt, rules)) continue;

          totalRevenue += t.amount;
          transactions += 1;
          const cur = (byPhone[t.key10] ??= { amount: 0, txns: 0, lastPaidAt: null });
          cur.amount += t.amount;
          cur.txns += 1;
          const iso = t.paidAt ? new Date(t.paidAt).toISOString() : null;
          if (iso && (!cur.lastPaidAt || iso > cur.lastPaidAt)) cur.lastPaidAt = iso;

          rows.push({
            id: `${t.id}:${pid}`,
            txnId: t.id,
            source: t.source,
            kind: t.kind,
            product: t.product,
            amount: t.amount,
            paidAt: iso,
            partnerId: pid,
            partnerName: partner.name,
            partnerSlug: partner.slug,
            partnerActive: partner.isActive,
            sharePercent,
            share: shareOf(t.amount, sharePercent),
            leadId: lead.id,
            leadName: lead.name,
            leadPhone: lead.phone,
            leadEmail: lead.email,
            leadCreatedAt: lead.createdAt.toISOString(),
            shared: false,
            owner: true,
          });
        }

        const revenue: PartnerRevenue = {
          available: true,
          totalRevenue,
          transactions,
          payingCustomers: Object.keys(byPhone).length,
          byPhone,
          payingLeadIds: mine.filter((l) => byPhone[l.key]).map((l) => l.id),
        };

        return { available: true, revenue, rows };
      } catch (e) {
        console.error("[partner-payments] Scoped Sales DB read failed:", e);
        return {
          available: false,
          reason: "unreachable" as const,
          revenue: { ...EMPTY_REV, available: false, reason: "unreachable" as const },
          rows: [],
        };
      }
    },
    { l1TtlMs: 15_000, shouldCache: (v) => v.available }
  );
}

export interface PaymentFilters {
  q: string;
  partner: string;
  product: string;
  source: "" | "payments" | "webhook";
  from: Date | null;
  to: Date | null;
  min: number | null;
  max: number | null;
  sortField: "paidAt" | "amount" | "share" | "partnerName" | "leadName";
  sortDir: "asc" | "desc";
}

const SORTS = ["paidAt", "amount", "share", "partnerName", "leadName"] as const;

function dateParam(v: string | null, endOfDay: boolean): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+05:30`); // dates are picked in IST
  return Number.isNaN(d.getTime()) ? null : d;
}

function numParam(v: string | null): number | null {
  if (v === null || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function parsePaymentFilters(sp: URLSearchParams): PaymentFilters {
  const sortField = (SORTS as readonly string[]).includes(sp.get("sortField") ?? "") ? (sp.get("sortField") as PaymentFilters["sortField"]) : "paidAt";
  const source = sp.get("source");
  return {
    q: (sp.get("q") ?? "").trim().slice(0, 80).toLowerCase(),
    partner: (sp.get("partner") ?? "").slice(0, 40),
    product: (sp.get("product") ?? "").slice(0, 120),
    source: source === "payments" || source === "webhook" ? source : "",
    from: dateParam(sp.get("from"), false),
    to: dateParam(sp.get("to"), true),
    min: numParam(sp.get("min")),
    max: numParam(sp.get("max")),
    sortField,
    sortDir: sp.get("sortOrder") === "asc" ? "asc" : "desc",
  };
}

export interface PaymentsSummary {
  revenue: number;
  share: number;
  payments: number;
  payingCustomers: number;
  partners: number;
}

/** Filters, sorts and totals the rows (in memory: the dataset is the paid leads only). */
export function applyPaymentFilters(rows: PaymentRow[], f: PaymentFilters): { rows: PaymentRow[]; summary: PaymentsSummary } {
  const digits = f.q.replace(/\D/g, "");
  const out = rows.filter((r) => {
    if (f.partner && r.partnerId !== f.partner) return false;
    if (f.source && r.source !== f.source) return false;
    if (f.product && r.product !== f.product) return false;
    if (f.min !== null && r.amount < f.min) return false;
    if (f.max !== null && r.amount > f.max) return false;
    if (f.from || f.to) {
      if (!r.paidAt) return false;
      const t = new Date(r.paidAt).getTime();
      if (f.from && t < f.from.getTime()) return false;
      if (f.to && t > f.to.getTime()) return false;
    }
    if (f.q) {
      const hay = `${r.leadName} ${r.leadEmail} ${r.txnId} ${r.partnerName} ${r.partnerSlug} ${r.product}`.toLowerCase();
      const phoneHit = digits.length >= 4 && r.leadPhone.replace(/\D/g, "").includes(digits);
      if (!hay.includes(f.q) && !phoneHit) return false;
    }
    return true;
  });

  const dir = f.sortDir === "asc" ? 1 : -1;
  out.sort((a, b) => {
    let c: number;
    if (f.sortField === "paidAt") {
      // payments without a date always go last
      if (!a.paidAt || !b.paidAt) return a.paidAt ? -1 : b.paidAt ? 1 : 0;
      c = a.paidAt < b.paidAt ? -1 : a.paidAt > b.paidAt ? 1 : 0;
    } else if (f.sortField === "amount" || f.sortField === "share") c = a[f.sortField] - b[f.sortField];
    else c = a[f.sortField].localeCompare(b[f.sortField], undefined, { sensitivity: "base" });
    return c * dir || (a.id < b.id ? -1 : 1);
  });

  const customers = new Set<string>();
  const partners = new Set<string>();
  let revenue = 0;
  let share = 0;
  let payments = 0;
  for (const r of out) {
    // A shared number is listed under each partner, but its payment counts once: for the partner who brought the person first.
    if (!r.owner) continue;
    payments += 1;
    revenue += r.amount;
    share += r.share;
    customers.add(phoneKey(r.leadPhone));
    partners.add(r.partnerId);
  }
  return { rows: out, summary: { revenue, share, payments, payingCustomers: customers.size, partners: partners.size } };
}

export interface PartnerEarningsPoint {
  date: string;
  revenue: number;
  share: number;
}

/** Daily IST ("YYYY-MM-DD") revenue and partner share series for attributed payments. */
export function summarizePartnerEarningsTrend(
  rows: readonly { paidAt: string | null; amount: number; share: number }[]
): PartnerEarningsPoint[] {
  const byDay = new Map<string, { revenue: number; share: number }>();
  for (const r of rows) {
    if (!r.paidAt) continue;
    const d = new Date(r.paidAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const cur = byDay.get(key) ?? { revenue: 0, share: 0 };
    cur.revenue += r.amount;
    cur.share += r.share;
    byDay.set(key, cur);
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, revenue: Math.round(v.revenue), share: Math.round(v.share) }));
}

export function todayISTDateKey(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
