import { dbConnect } from "./db";
import { Lead } from "./models/Lead";
import { Partner } from "./models/Partner";
import { getSalesDb, isSalesDbConfigured } from "./sales-db";
import { getRevenueRules, paymentCounts } from "./revenue-rules";
import { cacheWrap } from "./redis";

/** Lead filter that belongs to a partner: by id, plus older leads that only stored the slug. */
export const partnerLeadMatch = (partner: { _id: unknown; slug: string }) => ({
  $or: [{ partnerId: partner._id }, { partnerSlug: partner.slug }],
});

/** Last 10 digits of any phone format ("+91 98..", "9198..", "98.."); "" when too short to trust. */
export function phoneKey(phone: unknown): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

export interface PaidInfo {
  amount: number;
  txns: number;
  lastPaidAt: string | null;
}

export interface PartnerRevenue {
  /** false when the second DB is not configured or unreachable. */
  available: boolean;
  reason?: "not_configured" | "unreachable";
  totalRevenue: number;
  transactions: number;
  /** Distinct people (phone numbers) that paid. */
  payingCustomers: number;
  /** Keyed by phoneKey(). */
  byPhone: Record<string, PaidInfo>;
  /** Lead ids (strings) whose phone has at least one payment. */
  payingLeadIds: string[];
}

const EMPTY: PartnerRevenue = { available: true, totalRevenue: 0, transactions: 0, payingCustomers: 0, byPhone: {}, payingLeadIds: [] };
const CACHE_MS = 60_000;
/** Phone spellings per query, and how many queries run at once. */
const CHUNK = 2000;
const PARALLEL = 6;

const g = globalThis as unknown as { _revCache?: Map<string, { at: number; v: unknown }> };
const cache = (g._revCache ??= new Map());

/** One payment, after the union of `payments` and `webhookevents` (one entry per transaction id). */
export interface Txn {
  id: string;
  source: "payments" | "webhook";
  key10: string;
  amount: number;
  paidAt: Date | null;
  /** Payment plan/kind as the CRM labels it (payments only), e.g. "RECURRING_2500". */
  kind: string;
  /** Product name from the CRM (product / plan / course field), falling back to kind. */
  product: string;
}

const PRODUCT_FIELDS = ["product", "productName", "product_name", "planName", "plan", "courseName", "course", "itemName", "item_name", "title"];
function productOf(doc: Record<string, unknown> | undefined, fallback: string): string {
  for (const f of PRODUCT_FIELDS) {
    const v = doc?.[f];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object" && typeof (v as { name?: unknown }).name === "string") return String((v as { name: string }).name).trim();
  }
  return fallback || "Other";
}
const productProjection = Object.fromEntries(PRODUCT_FIELDS.map((f) => [f, 1]));
const payloadProductProjection = Object.fromEntries(PRODUCT_FIELDS.map((f) => [`payload.${f}`, 1]));

/** Every phone spelling the Sales CRM might store for these leads: "+91..", "91..", "98..". */
export function phoneForms(phones: string[]): string[] {
  const forms = new Set<string>();
  for (const phone of phones) {
    const k = phoneKey(phone);
    if (!k) continue;
    const digits = phone.replace(/\D/g, "");
    forms.add(phone);
    forms.add(digits);
    forms.add(`+${digits}`);
    forms.add(k);
  }
  return [...forms];
}

/**
 * The core match. Looks the given phone keys up in the Sales CRM and returns paid totals per phone key.
 * `payments` (status SUCCESS) is the source of truth; `webhookevents` (verified, non-refunded purchases)
 * add what payments lacks. Both are unioned by transaction id, so one payment is counted once.
 * Read-only: `find` with projections only.
 */
async function paidByPhone(keys: Set<string>, forms: string[], leadAt?: Map<string, Date>): Promise<Record<string, PaidInfo>> {
  const byPhone: Record<string, PaidInfo> = {};
  const rules = await getRevenueRules();
  for (const t of await fetchTxns(keys, forms)) {
    if (!paymentCounts(t.paidAt, leadAt?.get(t.key10), rules)) continue;
    const cur = (byPhone[t.key10] ??= { amount: 0, txns: 0, lastPaidAt: null });
    cur.amount += t.amount;
    cur.txns += 1;
    const iso = t.paidAt ? new Date(t.paidAt).toISOString() : null;
    if (iso && (!cur.lastPaidAt || iso > cur.lastPaidAt)) cur.lastPaidAt = iso;
  }
  return byPhone;
}

/** Every successful transaction for these phone keys, unioned and de-duplicated by transaction id. */
export async function fetchTxns(keys: Set<string>, forms: string[]): Promise<Txn[]> {
  const db = await getSalesDb();
  const txns = new Map<string, Txn>();
  const keyOf = (...phones: unknown[]) => phones.map(phoneKey).find((k) => k && keys.has(k)) ?? "";

  const payments: Record<string, unknown>[] = [];
  const webhooks: Record<string, unknown>[] = [];
  const chunks = Array.from({ length: Math.ceil(forms.length / CHUNK) }, (_, i) => forms.slice(i * CHUNK, (i + 1) * CHUNK));
  const read = async (chunk: string[]) => {
    const [p, w] = await Promise.all([
      db
        .collection("payments")
        .find(
          { status: "SUCCESS", $or: [{ leadPhone: { $in: chunk } }, { memberPhone: { $in: chunk } }] },
          { projection: { transactionId: 1, amount: 1, paidAt: 1, leadPhone: 1, memberPhone: 1, kind: 1, ...productProjection } }
        )
        .toArray(),
      db
        .collection("webhookevents")
        .find(
          { eventType: "purchase", $or: [{ "payload.phone": { $in: chunk } }, { "payload.buyer_phone": { $in: chunk } }] },
          {
            projection: {
              dedupeKey: 1,
              amount: 1,
              paidAt: 1,
              "payload.transaction_id": 1,
              "payload.phone": 1,
              "payload.buyer_phone": 1,
              "payload.refund_status": 1,
              "payload.payment_verified": 1,
              ...payloadProductProjection,
            },
          }
        )
        .toArray(),
    ]);
    for (const d of p) payments.push(d);
    for (const d of w) webhooks.push(d);
  };
  for (let i = 0; i < chunks.length; i += PARALLEL) await Promise.all(chunks.slice(i, i + PARALLEL).map(read));

  for (const d of payments) {
    const amount = Number(d.amount);
    const key10 = keyOf(d.leadPhone, d.memberPhone);
    if (!key10 || !Number.isFinite(amount) || amount <= 0) continue;
    const key = (d.transactionId as string) || `p:${String(d._id)}`;
    if (!txns.has(key)) txns.set(key, { id: key, source: "payments", key10, amount, paidAt: (d.paidAt as Date) ?? null, kind: String(d.kind ?? ""), product: productOf(d, String(d.kind ?? "")) });
  }

  for (const d of webhooks) {
    const payload = (d.payload ?? {}) as Record<string, unknown>;
    const amount = Number(d.amount);
    const key10 = keyOf(payload.phone, payload.buyer_phone);
    if (!key10 || !Number.isFinite(amount) || amount <= 0) continue;
    const refund = String(payload.refund_status ?? "none").toLowerCase();
    if (refund !== "none" && refund !== "") continue;
    if (String(payload.payment_verified ?? "true").toLowerCase() === "false") continue;
    const key = (payload.transaction_id as string) || String(d.dedupeKey ?? "").replace(/^[^:]+:/, "") || `w:${String(d._id)}`;
    if (!txns.has(key)) txns.set(key, { id: key, source: "webhook", key10, amount, paidAt: (d.paidAt as Date) ?? null, kind: "", product: productOf(payload, "") });
  }

  return [...txns.values()];
}

/** One partner's summary out of the paid-by-phone map. */
function summarize(leadsOfPartner: { id: string; key: string }[], paid: Record<string, PaidInfo>): PartnerRevenue {
  const keys = new Set(leadsOfPartner.map((l) => l.key));
  const byPhone: Record<string, PaidInfo> = {};
  let totalRevenue = 0;
  let transactions = 0;
  for (const k of keys) {
    const info = paid[k];
    if (!info) continue;
    byPhone[k] = info;
    totalRevenue += info.amount;
    transactions += info.txns;
  }
  return {
    available: true,
    totalRevenue,
    transactions,
    payingCustomers: Object.keys(byPhone).length,
    byPhone,
    payingLeadIds: leadsOfPartner.filter((l) => byPhone[l.key]).map((l) => l.id),
  };
}

/**
 * First-partner rule: a person (phone) earns revenue for ONE partner only, the one whose lead for that phone is the
 * oldest. Direct (no partner) leads do not count as an owner. Returns phoneKey -> owner partner id / slug.
 */
export async function ownersOf(phones: string[]): Promise<Map<string, { partnerId: string | null; partnerSlug: string; createdAt: Date }>> {
  const owners = new Map<string, { partnerId: string | null; partnerSlug: string; createdAt: Date }>();
  if (!phones.length) return owners;
  const rows = await Lead.find({ phone: { $in: phoneForms(phones) }, partnerSlug: { $ne: "direct" } })
    .select("phone partnerId partnerSlug createdAt")
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  for (const r of rows) {
    const k = phoneKey(r.phone);
    if (k && !owners.has(k)) owners.set(k, { partnerId: r.partnerId ? String(r.partnerId) : null, partnerSlug: r.partnerSlug, createdAt: r.createdAt });
  }
  return owners;
}

export const ownedBy = (owner: { partnerId: string | null; partnerSlug: string } | undefined, partner: { _id: unknown; slug: string }) =>
  !!owner && (owner.partnerId ? owner.partnerId === String(partner._id) : owner.partnerSlug === partner.slug);

/** Revenue that came from one partner's leads (only people this partner brought first). Cached in Redis + memory. */
export async function getPartnerRevenue(partner: { _id: unknown; slug: string }): Promise<PartnerRevenue> {
  if (!isSalesDbConfigured()) return { ...EMPTY, available: false, reason: "not_configured" };

  const cacheKey = `p:${String(partner._id)}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.v as PartnerRevenue;

  const value = await cacheWrap<PartnerRevenue>(
    `revenue:partner:${String(partner._id)}`,
    60,
    async () => {
      try {
        await dbConnect();
        const leads = await Lead.find(partnerLeadMatch(partner) as never).select("phone").lean();
        const all = leads.map((l) => ({ id: String(l._id), key: phoneKey(l.phone), phone: String(l.phone) })).filter((l) => l.key);
        if (all.length === 0) return EMPTY;
        const owners = await ownersOf(all.map((l) => l.phone));
        const mine = all.filter((l) => ownedBy(owners.get(l.key), partner));
        if (mine.length === 0) return EMPTY;
        const leadAt = new Map(mine.map((l) => [l.key, owners.get(l.key)!.createdAt]));
        const paid = await paidByPhone(new Set(mine.map((l) => l.key)), phoneForms(mine.map((l) => l.phone)), leadAt);
        return summarize(mine, paid);
      } catch (e) {
        console.error("[partner-revenue] Sales DB read failed:", e);
        return { ...EMPTY, available: false, reason: "unreachable" };
      }
    },
    { l1TtlMs: 15_000, shouldCache: (v) => v.available }
  );

  if (value.available) cache.set(cacheKey, { at: Date.now(), v: value });
  return value;
}

export interface PartnerRevenueRow {
  totalRevenue: number;
  transactions: number;
  payingCustomers: number;
}

/**
 * Revenue for every partner in one pass (admin table): all leads are read once, the Sales CRM is
 * queried once, and the result is split per partner. Keyed by partner id (string).
 */
export async function getRevenueForPartners(): Promise<{ available: boolean; reason?: PartnerRevenue["reason"]; byPartner: Map<string, PartnerRevenueRow> }> {
  const byPartner = new Map<string, PartnerRevenueRow>();
  if (!isSalesDbConfigured()) return { available: false, reason: "not_configured", byPartner };

  const hit = cache.get("all");
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.v as { available: boolean; byPartner: Map<string, PartnerRevenueRow> };

  const cached = await cacheWrap<{ available: boolean; reason?: PartnerRevenue["reason"]; entries: [string, PartnerRevenueRow][] }>(
    "revenue:partners:all",
    60,
    async () => {
      const localMap = new Map<string, PartnerRevenueRow>();
      try {
        await dbConnect();
        // Every partner, whoever asks: the answer is shared, and older leads only carry the slug of their partner.
        const idBySlug = new Map((await Partner.find({}).select("slug").lean()).map((p) => [p.slug, String(p._id)]));
        // Oldest first: the first partner lead for a phone owns it (first-partner rule, see ownersOf).
        const leads = await Lead.find({ partnerSlug: { $ne: "direct" } }).select("partnerId partnerSlug phone createdAt").sort({ createdAt: 1, _id: 1 }).lean();

        const perPartner = new Map<string, { id: string; key: string }[]>();
        const allKeys = new Set<string>();
        const allPhones: string[] = [];
        const ownerOfKey = new Map<string, string>();
        const leadAt = new Map<string, Date>();
        for (const l of leads) {
          const key = phoneKey(l.phone);
          const pid = l.partnerId ? String(l.partnerId) : idBySlug.get(l.partnerSlug);
          if (!key || !pid) continue;
          if (!ownerOfKey.has(key)) {
            ownerOfKey.set(key, pid);
            leadAt.set(key, l.createdAt);
          }
          if (ownerOfKey.get(key) !== pid) continue; // someone else brought this person first
          (perPartner.get(pid) ?? perPartner.set(pid, []).get(pid)!).push({ id: String(l._id), key });
          if (!allKeys.has(key)) {
            allKeys.add(key);
            allPhones.push(String(l.phone));
          }
        }

        const paid = allKeys.size ? await paidByPhone(allKeys, phoneForms(allPhones), leadAt) : {};
        for (const [pid, ls] of perPartner) {
          const s = summarize(ls, paid);
          localMap.set(pid, { totalRevenue: s.totalRevenue, transactions: s.transactions, payingCustomers: s.payingCustomers });
        }
        return { available: true, entries: [...localMap.entries()] };
      } catch (e) {
        console.error("[partner-revenue] Sales DB read failed (all partners):", e);
        return { available: false, reason: "unreachable", entries: [] };
      }
    },
    { l1TtlMs: 15_000, shouldCache: (v) => v.available }
  );

  for (const [k, v] of cached.entries) byPartner.set(k, v);
  const value = { available: cached.available, ...(cached.reason ? { reason: cached.reason } : {}), byPartner };
  if (cached.available) cache.set("all", { at: Date.now(), v: value });
  return value;
}

export const shareOf = (total: number, percent?: number | null): number =>
  Math.round((total * Math.min(100, Math.max(0, Number(percent) || 0))) / 100);
