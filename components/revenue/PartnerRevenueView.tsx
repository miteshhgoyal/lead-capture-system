import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { Partner } from "@/lib/models/Partner";
import { getPartnerPayments } from "@/lib/partner-payments";
import { describeRules, getRevenueRules } from "@/lib/revenue-rules";
import { phoneKey } from "@/lib/partner-revenue";
import { maskEmail, maskPhone } from "@/lib/mask";
import { formatINR } from "@/lib/format";
import { Card, PageHeader, StatTile } from "@/components/admin/AdminPrimitives";

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "–");

/**
 * Revenue breakdown for one partner. Server-rendered: with `mask`, phone and email are masked on the server,
 * so the real values never reach the browser (partner portal). Admin passes mask={false}.
 */
export async function PartnerRevenueView({ partnerId: id, mask, admin }: { partnerId: string; mask: boolean; admin: boolean }) {
  await dbConnect();
  const partner = await Partner.findById(id).select("name slug sharePercent").lean();
  if (!partner) return null;

  const [data, rules] = await Promise.all([getPartnerPayments(), getRevenueRules()]);
  // Only payments this partner owns (first-partner rule), already filtered by the revenue rules.
  const rows = data.rows.filter((r) => r.partnerId === id && r.owner);
  const sharePercent = partner.sharePercent ?? 0;
  const showPhone = (p: string) => (mask ? maskPhone(p) : p);
  const showEmail = (e: string) => (mask ? maskEmail(e) : e || "–");

  const revenue = rows.reduce((a, r) => a + r.amount, 0);
  const share = rows.reduce((a, r) => a + r.share, 0);

  const byProduct = new Map<string, { count: number; revenue: number; share: number; people: Set<string> }>();
  for (const r of rows) {
    const p = byProduct.get(r.product) ?? { count: 0, revenue: 0, share: 0, people: new Set<string>() };
    p.count += 1; p.revenue += r.amount; p.share += r.share; p.people.add(phoneKey(r.leadPhone));
    byProduct.set(r.product, p);
  }
  const products = [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  type LeadAgg = { name: string; phone: string; email: string; joined: string; total: number; share: number; txns: typeof rows };
  const byLead = new Map<string, LeadAgg>();
  for (const r of rows) {
    const l = byLead.get(r.leadId) ?? { name: r.leadName, phone: r.leadPhone, email: r.leadEmail, joined: r.leadCreatedAt, total: 0, share: 0, txns: [] };
    l.total += r.amount; l.share += r.share; l.txns.push(r);
    byLead.set(r.leadId, l);
  }
  const leads = [...byLead.values()].sort((a, b) => b.total - a.total);
  for (const l of leads) l.txns.sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""));

  const th = "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-mute";
  const td = "px-3 py-2 text-cell text-ink";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={admin ? `${partner.name} – Revenue` : "My Revenue"}
        description={admin ? `/${partner.slug} · Share ${sharePercent}% · ${describeRules(rules)}` : `Payments from people who joined through your link · Your share ${sharePercent}% · ${describeRules(rules)}`}
      >
        {admin && <Link href="/admin/payments" className="text-meta font-semibold text-accent hover:underline">Revenue rules & all payments →</Link>}
      </PageHeader>

      {!data.available && <Card className="p-4 text-sm text-mute">The Sales DB is not available right now, so revenue cannot be shown.</Card>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Revenue" value={formatINR(revenue)} />
        <StatTile label={admin ? `Partner share (${sharePercent}%)` : `Your share (${sharePercent}%)`} value={formatINR(share)} />
        <StatTile label="Payments" value={rows.length.toLocaleString()} />
        <StatTile label="Paying customers" value={leads.length.toLocaleString()} />
      </div>

      <Card className="overflow-x-auto p-0">
        <h3 className="px-4 pt-4 text-cell font-semibold text-ink">By product</h3>
        <table className="mt-2 w-full">
          <thead className="border-b border-hairline"><tr><th className={th}>Product</th><th className={th}>Payments</th><th className={th}>Customers</th><th className={`${th} text-right`}>Revenue</th><th className={`${th} text-right`}>{admin ? "Partner share" : "Your share"}</th></tr></thead>
          <tbody>
            {products.length === 0 && <tr><td className={`${td} text-mute`} colSpan={5}>No payments yet.</td></tr>}
            {products.map(([name, p]) => (
              <tr key={name} className="border-b border-hairline last:border-0">
                <td className={td}>{name}</td><td className={td}>{p.count}</td><td className={td}>{p.people.size}</td>
                <td className={`${td} text-right font-semibold tabular-nums`}>{formatINR(p.revenue)}</td>
                <td className={`${td} text-right tabular-nums`}>{formatINR(p.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto p-0">
        <h3 className="px-4 pt-4 text-cell font-semibold text-ink">By customer <span className="font-normal text-mute">({mask ? "contact details masked – " : ""}click a row for payment history)</span></h3>
        <div className="mt-2 divide-y divide-hairline">
          {leads.length === 0 && <p className={`${td} text-mute`}>No paying customers yet.</p>}
          {leads.map((l, i) => (
            <details key={i} className="group">
              <summary className="grid cursor-pointer grid-cols-2 gap-2 px-4 py-3 hover:bg-alt sm:grid-cols-[1.4fr_1fr_1.4fr_.8fr_1fr_1fr]">
                <span className="font-medium text-ink">{l.name}</span>
                <span className="font-mono text-[12px] text-mute">{showPhone(l.phone)}</span>
                <span className="truncate font-mono text-[12px] text-mute">{showEmail(l.email)}</span>
                <span className="text-[12px] text-mute">{l.txns.length} paid</span>
                <span className="text-right font-semibold tabular-nums text-up">{formatINR(l.total)}</span>
                <span className="text-right tabular-nums text-ink">share {formatINR(l.share)}</span>
              </summary>
              <div className="bg-alt/50 px-4 pb-3">
                <p className="py-2 text-[11px] text-faint">{admin ? "Came via partner" : "Joined through your link"} on {fmt(l.joined)}</p>
                <table className="w-full">
                  <thead><tr><th className={th}>Paid on</th><th className={th}>Product</th><th className={`${th} text-right`}>Amount</th><th className={`${th} text-right`}>Share</th></tr></thead>
                  <tbody>
                    {l.txns.map((t) => (
                      <tr key={t.id}><td className={td}>{fmt(t.paidAt)}</td><td className={td}>{t.product}</td><td className={`${td} text-right tabular-nums`}>{formatINR(t.amount)}</td><td className={`${td} text-right tabular-nums`}>{formatINR(t.share)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </Card>
    </div>
  );
}
