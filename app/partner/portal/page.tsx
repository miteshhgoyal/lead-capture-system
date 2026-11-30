import Link from "next/link";
import { AlertTriangle, BellRing } from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { countPendingApprovals } from "@/lib/telegram/deliveries";
import { getPartnerSession } from "@/lib/partner-auth";
import { getPartnerRevenue, partnerLeadMatch, shareOf } from "@/lib/partner-revenue";
import { maskEmail, maskPhone } from "@/lib/mask";
import { compactINR, formatINR } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/admin/AdminPrimitives";
import { ShareLinkCard } from "./PortalClient";
import { OnboardingCard } from "./OnboardingCard";
import { getOnboarding } from "@/lib/onboarding";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; variant: "accent" | "up" | "down" | "mute" }> = {
  new: { label: "New", variant: "accent" },
  contacted: { label: "Contacted", variant: "mute" },
  joined: { label: "Joined", variant: "up" },
  "not-interested": { label: "Not interested", variant: "down" },
};

export default async function PartnerDashboardPage() {
  const partner = (await getPartnerSession())!; // layout already redirects when signed out
  await dbConnect();

  const match = partnerLeadMatch(partner) as never;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

  const [revenue, total, today, week, recent, pendingTelegram, onboarding] = await Promise.all([
    getPartnerRevenue(partner),
    Lead.countDocuments(match),
    Lead.countDocuments({ $and: [match, { createdAt: { $gte: startOfToday } }] } as never),
    Lead.countDocuments({ $and: [match, { createdAt: { $gte: weekAgo } }] } as never),
    Lead.find(match).select("name phone email status createdAt").sort({ createdAt: -1 }).limit(6).lean(),
    countPendingApprovals(partner._id),
    getOnboarding(partner),
  ]);

  const percent = partner.sharePercent ?? 0;
  const share = shareOf(revenue.totalRevenue, percent);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title={`Welcome, ${partner.name}`} description="Your leads and the revenue they brought in." />

      <OnboardingCard data={onboarding} slug={partner.slug} />

      {pendingTelegram > 0 && (
        <Link href="/partner/portal/telegram" className="block">
          <Card className="flex items-center justify-between gap-3 border-gold/30 p-5">
            <div className="flex items-center gap-3">
              <BellRing className="size-5 shrink-0 text-[#f2b33d]" aria-hidden />
              <p className="font-semibold text-ink">
                {pendingTelegram === 1 ? "1 Telegram message is" : `${pendingTelegram} Telegram messages are`} waiting for your approval
              </p>
            </div>
            <span className="text-cell font-semibold text-accent">Review →</span>
          </Card>
        </Link>
      )}

      {/* Overview: one structured panel instead of loose cards */}
      <section className="border border-hairline bg-card">
        <div className="border-b border-hairline px-5 py-4">
          <ShareLinkCard slug={partner.slug} bare />
        </div>

        <OverviewRow title="Leads" description="People who signed up through your page.">
          <Metric label="Total leads" value={total.toLocaleString()} />
          <Metric label="Today" value={today.toLocaleString()} />
          <Metric label="Last 7 days" value={week.toLocaleString()} />
          <Metric
            label="Paying customers"
            value={revenue.available ? revenue.payingCustomers.toLocaleString() : "–"}
            sub={revenue.available && total > 0 ? `${((revenue.payingCustomers / total) * 100).toFixed(1)}% of leads` : undefined}
          />
        </OverviewRow>

        <OverviewRow title="Earnings" description="Revenue from your leads and your business share." last>
          {revenue.available ? (
            <>
              <Metric
                label="Revenue from your leads"
                value={formatINR(revenue.totalRevenue)}
                sub={`${revenue.transactions.toLocaleString()} payments · ${revenue.payingCustomers.toLocaleString()} customers`}
              />
              <Metric label="Revenue per lead" value={formatINR(total ? revenue.totalRevenue / total : 0)} />
              <Metric label="Business share" value={`${percent}%`} sub={percent > 0 ? undefined : "Not set yet. Contact the admin."} />
              <Metric label="Your share" value={formatINR(share)} sub={percent > 0 ? `${compactINR(share)} of ${compactINR(revenue.totalRevenue)}` : undefined} accent />
            </>
          ) : (
            <div className="col-span-2 flex items-start gap-3 bg-card p-5 lg:col-span-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-ink" aria-hidden />
              <div>
                <p className="font-semibold text-ink">Revenue is not available right now</p>
                <p className="text-cell text-mute">
                  {revenue.reason === "not_configured" ? "The revenue database has not been connected yet." : "The revenue database could not be reached. Please try again in a moment."} Your leads are not affected.
                </p>
              </div>
            </div>
          )}
        </OverviewRow>
      </section>

      {/* Recent leads */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 className="font-semibold text-ink">Recent leads</h2>
          <Link href="/partner/portal/leads" className="text-cell font-semibold text-accent">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <p className="p-10 text-center text-mute">No leads yet. Share your link to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-cell">
              <thead className="bg-alt text-meta font-semibold uppercase tracking-wider text-mute">
                <tr>{["Name", "Phone", "Email", "Status", "Date"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {recent.map((l) => (
                  <tr key={String(l._id)}>
                    <td className="px-4 py-3 font-medium">{l.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{maskPhone(l.phone)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{maskEmail(l.email)}</td>
                    <td className="px-4 py-3"><Badge variant={STATUS[l.status]?.variant ?? "mute"}>{STATUS[l.status]?.label ?? l.status}</Badge></td>
                    <td className="whitespace-nowrap px-4 py-3 text-mute">{l.createdAt.toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

/** One labelled row of the overview: section name on the left, its numbers in a hairline grid on the right. */
function OverviewRow({ title, description, last = false, children }: { title: string; description: string; last?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid md:grid-cols-[220px_1fr] ${last ? "" : "border-b border-hairline"}`}>
      <div className="border-b border-hairline px-5 py-4 md:border-b-0 md:border-r">
        <h2 className="text-label font-semibold uppercase tracking-wider text-ink">{title}</h2>
        <p className="mt-1 text-meta text-mute">{description}</p>
      </div>
      <div className="grid grid-cols-2 gap-px bg-hairline lg:grid-cols-4">{children}</div>
    </div>
  );
}

function Metric({ label, value, sub, accent = false }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="bg-card px-5 py-4">
      <p className="text-meta text-mute">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight ${accent ? "text-accent" : "text-ink"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-meta text-mute">{sub}</p>}
    </div>
  );
}
