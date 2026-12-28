import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  CreditCard,
  IndianRupee,
  Percent,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/lib/models/Lead";
import { countPendingApprovals } from "@/lib/telegram/deliveries";
import { getPartnerSession } from "@/lib/partner-auth";
import { partnerLeadMatch, shareOf } from "@/lib/partner-revenue";
import { getSinglePartnerPayments, summarizePartnerEarningsTrend, todayISTDateKey } from "@/lib/partner-payments";
import { maskEmail, maskPhone } from "@/lib/mask";
import { compactINR, formatINR } from "@/lib/format";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  StatTile,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { PartnerRevenueTrendCard } from "@/components/revenue/PartnerRevenueTrendCard";
import {
  PartnerLeadsInsights,
  type PartnerCapitalItem,
  type PartnerDailyLeadsPoint,
  type PartnerStatusSummary,
} from "@/components/partner/PartnerLeadsInsights";
import { ShareLinkCard } from "./PortalClient";
import { OnboardingCard } from "./OnboardingCard";
import { ChannelAdminCard } from "./ChannelAdminCard";
import { ownerChannel } from "@/lib/signup-channel";
import { getOnboarding } from "@/lib/onboarding";
import { cacheWrap } from "@/lib/redis";
import { partnerDashKey } from "@/lib/partner-auth";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  new: { label: "New", variant: "accent" },
  contacted: { label: "Contacted", variant: "warn" },
  joined: { label: "Joined", variant: "up" },
  "not-interested": { label: "Not interested", variant: "down" },
};

export default async function PartnerDashboardPage() {
  const partner = await getPartnerSession();
  if (!partner) redirect("/partner/login");
  await dbConnect();

  const match = partnerLeadMatch(partner) as never;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(startOfToday.getTime() - 7 * 24 * 3600 * 1000);

  // Lead stats are cached per partner (L1 + Redis, 20 s) and dropped as soon as a new lead arrives,
  // so moving around the portal does not re-run 9 aggregations every time.
  const loadLeadStats = async () => {
    const [total, today, week, recent, leadsByDayRaw, statusRaw, capitalRaw, experienceRaw, stateRaw] = await Promise.all([
        Lead.countDocuments(match),
        Lead.countDocuments({ $and: [match, { createdAt: { $gte: startOfToday } }] } as never),
        Lead.countDocuments({ $and: [match, { createdAt: { $gte: weekAgo } }] } as never),
        Lead.find(match).select("name phone email status createdAt").sort({ createdAt: -1 }).limit(6).lean()
          .then((rows) => rows.map((l) => ({ _id: String(l._id), name: l.name, phone: l.phone, email: l.email, status: l.status, createdAt: new Date(l.createdAt).toISOString() }))),
        Lead.aggregate<{ _id: string; total: number; new: number; contacted: number; joined: number; notInterested: number }>([
          { $match: { $and: [match, { createdAt: { $type: "date" } }] } as never },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+05:30" } },
              total: { $sum: 1 },
              new: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
              contacted: { $sum: { $cond: [{ $eq: ["$status", "contacted"] }, 1, 0] } },
              joined: { $sum: { $cond: [{ $eq: ["$status", "joined"] }, 1, 0] } },
              notInterested: { $sum: { $cond: [{ $eq: ["$status", "not-interested"] }, 1, 0] } },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Lead.aggregate<{ _id: string; count: number }>([
          { $match: match },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Lead.aggregate<{ _id: string | null; count: number }>([
          { $match: match },
          { $group: { _id: "$capital", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
        ]),
        Lead.aggregate<{ _id: string | null; count: number }>([
          { $match: { $and: [match, { experience: { $nin: [null, ""] } }] } as never },
          { $group: { _id: "$experience", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Lead.aggregate<{ _id: string | null; count: number }>([
          { $match: { $and: [match, { state: { $nin: [null, ""] } }] } as never },
          { $group: { _id: "$state", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
        ]),
    ]);
    return { total, today, week, recent, leadsByDayRaw, statusRaw, capitalRaw, experienceRaw, stateRaw };
  };

  const [paymentsData, stats, pendingTelegram, onboarding, channel] = await Promise.all([
    getSinglePartnerPayments(partner),
    cacheWrap(partnerDashKey(partner._id), 20, loadLeadStats, { l1TtlMs: 10_000 }),
    countPendingApprovals(partner._id),
    getOnboarding(partner),
    ownerChannel(partner),
  ]);
  const { total, today, week, leadsByDayRaw, statusRaw, capitalRaw, experienceRaw, stateRaw } = stats;
  const recent = stats.recent.map((l) => ({ ...l, createdAt: new Date(l.createdAt) }));

  const revenue = paymentsData.revenue;
  const percent = partner.sharePercent ?? 0;
  const share = shareOf(revenue.totalRevenue, percent);
  const earningsTrend = summarizePartnerEarningsTrend(paymentsData.rows);
  const todayKey = todayISTDateKey();
  const leadsTrend: PartnerDailyLeadsPoint[] = leadsByDayRaw.map((d) => ({
    date: d._id,
    total: d.total,
    new: d.new,
    contacted: d.contacted,
    joined: d.joined,
    notInterested: d.notInterested,
  }));
  const statusMap = new Map(statusRaw.map((s) => [s._id, s.count]));
  const statusSummary: PartnerStatusSummary = {
    new: statusMap.get("new") ?? 0,
    contacted: statusMap.get("contacted") ?? 0,
    joined: statusMap.get("joined") ?? 0,
    notInterested: statusMap.get("not-interested") ?? 0,
    total,
  };
  const capitalBreakdown: PartnerCapitalItem[] = capitalRaw
    .filter((c) => Boolean(c._id && String(c._id).trim()))
    .map((c) => ({ label: String(c._id), count: c.count }));
  const toItems = (raw: { _id: string | null; count: number }[]): PartnerCapitalItem[] =>
    raw.filter((c) => Boolean(c._id && String(c._id).trim())).map((c) => ({ label: String(c._id), count: c.count }));
  const experienceBreakdown = toItems(experienceRaw);
  const stateBreakdown = toItems(stateRaw);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Welcome,"
        highlight={partner.name}
        description="Your leads, earnings, and public page performance."
        typed={[
          "Share your link. Every signup lands here.",
          "Company updates post to your Telegram in your own voice.",
          "Track earnings from every lead you bring.",
        ]}
      />

      <ShareLinkCard slug={partner.slug} />

      {channel && <ChannelAdminCard title={channel.title} initialInvite={channel.invite} />}

      <OnboardingCard data={onboarding} slug={partner.slug} />

      {pendingTelegram > 0 && (
        <Link href="/partner/portal/telegram" className="block">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-warn-border bg-warn-bg p-4 transition hover:opacity-95 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[4px] border border-warn-border bg-pure-white text-warn">
                <BellRing className="size-4" strokeWidth={1.35} aria-hidden="true" />
              </span>
              <p className="text-sm font-medium text-ink-black">
                {pendingTelegram === 1 ? "1 Telegram message is" : `${pendingTelegram} Telegram messages are`} waiting for your approval
              </p>
            </div>
            <span className="shrink-0 text-xs font-medium text-blue-edge">Review →</span>
          </div>
        </Link>
      )}

      {/* Leads KPI Bento Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink-black">Leads</h2>
            <p className="text-[13px] text-warm-gray">People who signed up through your page.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label="Total leads"
            value={total.toLocaleString()}
            href="/partner/portal/leads"
            actionLabel="View"
            icon={<Users className="size-4" strokeWidth={1.35} aria-hidden="true" />}
          />
          <StatTile
            label="Today"
            value={today.toLocaleString()}
            icon={<TrendingUp className="size-4" strokeWidth={1.35} aria-hidden="true" />}
          />
          <StatTile
            label="Last 7 days"
            value={week.toLocaleString()}
            icon={<CalendarDays className="size-4" strokeWidth={1.35} aria-hidden="true" />}
          />
          <StatTile
            label="Paying customers"
            value={revenue.available ? revenue.payingCustomers.toLocaleString() : "–"}
            subtext={revenue.available && total > 0 ? `${((revenue.payingCustomers / total) * 100).toFixed(1)}% of leads` : undefined}
            icon={<UserCheck className="size-4" strokeWidth={1.35} aria-hidden="true" />}
          />
        </div>

        <PartnerLeadsInsights
          points={leadsTrend}
          statusSummary={statusSummary}
          payingCustomers={revenue.available ? revenue.payingCustomers : null}
          capitalBreakdown={capitalBreakdown}
          experienceBreakdown={experienceBreakdown}
          stateBreakdown={stateBreakdown}
          todayKey={todayKey}
        />
      </section>

      {/* Earnings KPI Bento Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink-black">Earnings</h2>
            <p className="text-[13px] text-warm-gray">Revenue from your leads and your business share.</p>
          </div>
          <Link href="/partner/portal/revenue" className="text-xs font-medium text-blue-edge hover:underline">
            Revenue details →
          </Link>
        </div>

        {revenue.available ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Revenue from your leads"
              value={formatINR(revenue.totalRevenue)}
              subtext={`${revenue.transactions.toLocaleString()} payments · ${revenue.payingCustomers.toLocaleString()} customers`}
              icon={<IndianRupee className="size-4" strokeWidth={1.35} aria-hidden="true" />}
            />
            <StatTile
              label="Revenue per lead"
              value={formatINR(total ? revenue.totalRevenue / total : 0)}
              icon={<CreditCard className="size-4" strokeWidth={1.35} aria-hidden="true" />}
            />
            <StatTile
              label="Business share"
              value={`${percent}%`}
              subtext={percent > 0 ? undefined : "Not set yet. Contact the admin."}
              icon={<Percent className="size-4" strokeWidth={1.35} aria-hidden="true" />}
            />
            <StatTile
              label="Your share"
              value={formatINR(share)}
              subtext={percent > 0 ? `${compactINR(share)} of ${compactINR(revenue.totalRevenue)}` : undefined}
              href="/partner/portal/revenue"
              actionLabel="Breakdown"
              icon={<IndianRupee className="size-4" strokeWidth={1.35} aria-hidden="true" />}
            />
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-[10px] border border-warn-border bg-warn-bg p-5">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warn" strokeWidth={1.5} aria-hidden="true" />
            <div>
              <p className="font-medium text-ink-black">Revenue is not available right now</p>
              <p className="mt-0.5 text-sm text-warm-gray">
                {revenue.reason === "not_configured"
                  ? "The revenue database has not been connected yet."
                  : "The revenue database could not be reached. Please try again in a moment."}{" "}
                Your leads are not affected.
              </p>
            </div>
          </div>
        )}
      </section>

      {revenue.available && (
        <PartnerRevenueTrendCard
          points={earningsTrend}
          todayKey={todayKey}
          actionLabel="Breakdown"
          actionHref="/partner/portal/revenue"
        />
      )}

      {/* Recent Leads */}
      <Card className="overflow-hidden p-0">
        <div className="border-b border-stone-border px-6 py-4">
          <CardHeader
            title="Recent leads"
            description="Latest registrations attributed to your page"
            actionLabel="View all"
            actionHref="/partner/portal/leads"
          />
        </div>
        {recent.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState
              title="No leads yet"
              description="Share your public page link above to start capturing leads."
              icon={<Users className="size-5" strokeWidth={1.35} aria-hidden="true" />}
              bare
            />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-sm tabular-nums">
              <thead>
                <tr>
                  {["Name", "Phone", "Email", "Status", "Date"].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray first:sticky first:left-0 first:z-[3]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((l) => (
                  <tr key={String(l._id)} className="group">
                    <td className="sticky left-0 z-[1] border-b border-stone-border bg-pure-white px-3 py-2.5 font-medium text-ink-black group-hover:bg-stone-canvas">
                      {l.name}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 font-mono text-xs text-warm-gray group-hover:bg-stone-canvas">
                      {maskPhone(l.phone)}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 font-mono text-xs text-warm-gray group-hover:bg-stone-canvas">
                      {maskEmail(l.email)}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 group-hover:bg-stone-canvas">
                      <Badge variant={STATUS[l.status]?.variant ?? "mute"} dot>
                        {STATUS[l.status]?.label ?? l.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap border-b border-stone-border bg-pure-white px-3 py-2.5 text-xs text-warm-gray tabular-nums group-hover:bg-stone-canvas">
                      {l.createdAt.toLocaleDateString("en-IN")}
                    </td>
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
