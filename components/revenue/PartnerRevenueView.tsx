import Link from "next/link";
import { AlertTriangle, ArrowLeft, CreditCard, IndianRupee, Percent, Receipt, Users } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { getSinglePartnerPayments, summarizePartnerEarningsTrend, todayISTDateKey } from "@/lib/partner-payments";
import { describeRules, getRevenueRules } from "@/lib/revenue-rules";
import { phoneKey } from "@/lib/partner-revenue";
import { maskEmail, maskPhone } from "@/lib/mask";
import { formatINR } from "@/lib/format";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FormatCurrency,
  PageHeader,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { PartnerRevenueTrendCard } from "@/components/revenue/PartnerRevenueTrendCard";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "–";

/** The table holds each customer's payments, so a long list is sent page by page. */
const CUSTOMERS_PER_PAGE = 25;

/**
 * Revenue breakdown for one partner. Server-rendered: with `mask`, phone and email are masked on the server,
 * so the real values never reach the browser (partner portal). Admin passes mask={false}.
 */
export async function PartnerRevenueView({ partnerId: id, mask, admin, page: asked }: { partnerId: string; mask: boolean; admin: boolean; page?: string | string[] }) {
  await dbConnect();
  const partner = await Partner.findById(id).select("name slug isActive sharePercent").lean();
  if (!partner) return null;

  const [data, rules] = await Promise.all([
    getSinglePartnerPayments({ _id: partner._id, slug: partner.slug, name: partner.name, isActive: partner.isActive, sharePercent: partner.sharePercent }),
    getRevenueRules(),
  ]);
  const rows = data.rows;
  const sharePercent = partner.sharePercent ?? 0;
  const showPhone = (p: string) => (mask ? maskPhone(p) : p);
  const showEmail = (e: string) => (mask ? maskEmail(e) : e || "–");

  const revenue = rows.reduce((a, r) => a + r.amount, 0);
  const share = rows.reduce((a, r) => a + r.share, 0);

  const byProduct = new Map<string, { count: number; revenue: number; share: number; people: Set<string> }>();
  for (const r of rows) {
    const p = byProduct.get(r.product) ?? { count: 0, revenue: 0, share: 0, people: new Set<string>() };
    p.count += 1;
    p.revenue += r.amount;
    p.share += r.share;
    p.people.add(phoneKey(r.leadPhone));
    byProduct.set(r.product, p);
  }
  const products = [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  type LeadAgg = { id: string; name: string; phone: string; email: string; joined: string; total: number; share: number; txns: typeof rows };
  const byLead = new Map<string, LeadAgg>();
  for (const r of rows) {
    const l = byLead.get(r.leadId) ?? { id: r.leadId, name: r.leadName, phone: r.leadPhone, email: r.leadEmail, joined: r.leadCreatedAt, total: 0, share: 0, txns: [] };
    l.total += r.amount;
    l.share += r.share;
    l.txns.push(r);
    byLead.set(r.leadId, l);
  }
  const leads = [...byLead.values()].sort((a, b) => b.total - a.total);
  const pages = Math.max(1, Math.ceil(leads.length / CUSTOMERS_PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(asked) || 1));
  const shown = leads.slice((page - 1) * CUSTOMERS_PER_PAGE, page * CUSTOMERS_PER_PAGE);
  for (const l of shown) l.txns.sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""));

  const pager = "inline-flex h-9 items-center rounded-full border border-stone-border px-4 font-medium text-ink-black transition hover:bg-stone-canvas";
  const th =
    "sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-warm-gray first:sticky first:left-0 first:z-[3]";
  const td =
    "border-b border-stone-border bg-pure-white px-3 py-2.5 text-sm text-ink-black group-hover:bg-stone-canvas first:sticky first:left-0 first:z-[1]";

  return (
    <div className="space-y-8">
      <PageHeader
        title={admin ? `${partner.name} –` : "My"}
        highlight="Revenue"
        description={
          admin
            ? `/${partner.slug} · Share ${sharePercent}% · ${describeRules(rules)}`
            : `Payments from people who joined through your link · Your share ${sharePercent}% · ${describeRules(rules)}`
        }
      >
        {admin && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/partners"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-stone-border bg-transparent px-3.5 text-xs font-normal text-ink-black transition hover:bg-stone-canvas"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
              Partners
            </Link>
            {/* Masked = a sub-admin, who cannot open Payments. */}
            {!mask && (
            <Link
              href="/admin/payments"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-blue-edge/35 bg-blue-wash/60 px-3.5 text-xs font-medium text-ink-black transition hover:bg-blue-wash"
            >
              Revenue rules &amp; all payments →
            </Link>
            )}
          </div>
        )}
      </PageHeader>

      {!data.available && (
        <div className="flex items-start gap-3 rounded-2xl border border-warn-border bg-warn-bg p-4 text-sm text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>The Sales DB is not available right now, so revenue cannot be shown.</span>
        </div>
      )}

      {/* 4 KPI Bento Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Revenue"
          value={formatINR(revenue)}
          icon={<IndianRupee className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label={admin ? `Partner share (${sharePercent}%)` : `Your share (${sharePercent}%)`}
          value={formatINR(share)}
          icon={<Percent className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Payments"
          value={rows.length.toLocaleString()}
          icon={<CreditCard className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Paying customers"
          value={leads.length.toLocaleString()}
          icon={<Users className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
      </div>

      {data.available && (
        <PartnerRevenueTrendCard
          points={summarizePartnerEarningsTrend(rows)}
          todayKey={todayISTDateKey()}
          admin={admin}
        />
      )}

      {/* By Product */}
      <Card className="overflow-hidden p-0">
        <div className="border-b border-hairline px-5 py-4">
          <CardHeader title="By product" description="Attributed payments grouped by product" />
        </div>
        {products.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState
              title="No payments yet"
              description="Product revenue appears once attributed leads complete a payment."
              icon={<Receipt className="size-5" strokeWidth={1.5} aria-hidden="true" />}
              bare
            />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full border-separate border-spacing-0 tabular-nums">
              <thead>
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Payments</th>
                  <th className={th}>Customers</th>
                  <th className={`${th} text-right`}>Revenue</th>
                  <th className={`${th} text-right`}>{admin ? "Partner share" : "Your share"}</th>
                </tr>
              </thead>
              <tbody>
                {products.map(([name, p]) => (
                  <tr key={name} className="group">
                    <td className={`${td} font-medium`}>{name}</td>
                    <td className={`${td} tabular-nums`}>{p.count}</td>
                    <td className={`${td} tabular-nums`}>{p.people.size}</td>
                    <td className={`${td} text-right font-mono font-medium tabular-nums`}>
                      <FormatCurrency value={formatINR(p.revenue)} />
                    </td>
                    <td className={`${td} text-right font-mono font-medium tabular-nums text-blue-edge`}>
                      <FormatCurrency value={formatINR(p.share)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* By Customer */}
      <span id="customers" className="block scroll-mt-20" />
      <Card className="overflow-hidden p-0">
        <div className="border-b border-hairline px-5 py-4">
          <CardHeader
            title="By customer"
            description={`${mask ? "Contact details masked · " : ""}Expand a row to inspect payment history`}
          />
        </div>
        {leads.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState
              title="No paying customers yet"
              description="Customers who signed up through this partner and completed payment will appear here."
              icon={<Users className="size-5" strokeWidth={1.5} aria-hidden="true" />}
              bare
            />
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {shown.map((l) => (
              <details key={l.id} className="group">
                <summary className="grid cursor-pointer grid-cols-2 items-center gap-2 px-5 py-3.5 text-sm transition-colors hover:bg-surface-hover sm:grid-cols-[1.4fr_1fr_1.4fr_.8fr_1fr_1fr]">
                  <span className="font-medium text-ink">{l.name}</span>
                  <span className="font-mono text-xs text-mute">{showPhone(l.phone)}</span>
                  <span className="truncate font-mono text-xs text-mute">{showEmail(l.email)}</span>
                  <span>
                    <Badge variant="mute">{l.txns.length} paid</Badge>
                  </span>
                  <span className="text-right font-semibold tabular-nums text-up">{formatINR(l.total)}</span>
                  <span className="text-right text-xs font-medium tabular-nums text-ink-body">
                    share <span className="font-semibold text-ink">{formatINR(l.share)}</span>
                  </span>
                </summary>
                <div className="border-t border-hairline bg-bg-alt/40 px-5 pb-4 pt-2">
                  <p className="py-2 text-xs text-mute">
                    {admin ? "Came via partner" : "Joined through your link"} on {fmt(l.joined)}
                  </p>
                  <div className="overflow-x-auto portal-card rounded-xl border border-stone-border bg-pure-white">
                    <table className="w-full border-separate border-spacing-0 tabular-nums">
                      <thead>
                        <tr>
                          <th className={th}>Paid on</th>
                          <th className={th}>Product</th>
                          <th className={`${th} text-right`}>Amount</th>
                          <th className={`${th} text-right`}>Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {l.txns.map((t) => (
                          <tr key={t.id} className="group">
                            <td className={`${td} text-warm-gray`}>{fmt(t.paidAt)}</td>
                            <td className={td}>{t.product}</td>
                            <td className={`${td} text-right font-mono font-medium tabular-nums`}>{formatINR(t.amount)}</td>
                            <td className={`${td} text-right font-mono font-medium tabular-nums text-blue-edge`}>{formatINR(t.share)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="Customer pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3 text-sm">
            <span className="text-warm-gray tabular-nums">{(page - 1) * CUSTOMERS_PER_PAGE + 1} to {(page - 1) * CUSTOMERS_PER_PAGE + shown.length} of {leads.length.toLocaleString("en-IN")} customers</span>
            <span className="flex gap-2">
              {page > 1 && <Link href={`?page=${page - 1}#customers`} className={pager}>Previous</Link>}
              {page < pages && <Link href={`?page=${page + 1}#customers`} className={pager}>Next</Link>}
            </span>
          </nav>
        )}
      </Card>
    </div>
  );
}
