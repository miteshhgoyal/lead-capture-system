"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Briefcase,
  GraduationCap,
  MapPin,
  Globe,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  PageHeader,
  SegmentedControl,
  Skeleton,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { PortalAreaChart } from "@/components/portal/PortalCharts";
import { useApi } from "@/lib/use-api";

interface StatsData {
  metrics: {
    totalLeads: number;
    todayLeads: number;
    last7DaysLeads: number;
    last30DaysLeads: number;
    activePartnersCount: number;
  };
  statusBreakdown: { status: string; count: number }[];
  partnerBreakdown: { slug: string; name: string; count: number; sharePct: number }[];
  capitalBreakdown: { capital: string; count: number }[];
  professionBreakdown: { profession: string; count: number }[];
  countryBreakdown: { country: string; count: number }[];
  stateBreakdown?: { state: string; count: number }[];
  experienceBreakdown?: { experience: string; count: number }[];
  overTime: { date: string; count: number }[];
}

const RANGE_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
] as const;

export default function AdminOverviewPage() {
  const [range, setRange] = useState("30d");
  const { data, loading, error, reload } = useApi<StatsData>(`/api/admin/stats?range=${range}`);

  const chartData = (data?.overTime ?? []).map((d) => ({
    label: d.date.slice(5),
    fullLabel: d.date,
    value: d.count,
  }));

  const total30 = data?.metrics.last30DaysLeads ?? 0;
  const weeklyPace = data?.metrics.last7DaysLeads ?? 0;
  const dailyAvg7 = weeklyPace / 7;
  const todayCount = data?.metrics.todayLeads ?? 0;
  const deltaPct = weeklyPace > 0 ? Math.round(((todayCount - dailyAvg7) / Math.max(1, dailyAvg7)) * 100) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        highlight="Overview"
        description="Live lead acquisition performance, partner activity, and audience breakdown."
      >
        <SegmentedControl
          value={range}
          onChange={setRange}
          items={RANGE_OPTIONS}
        />
        <Link
          href="/admin/leads"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-blue-edge bg-blue-signal px-4 text-xs font-medium text-pure-white shadow-seline-subtle transition hover:bg-blue-edge"
        >
          View All Leads
        </Link>
      </PageHeader>

      {error && !loading && (
        <ErrorState message={error} onRetry={() => void reload()} />
      )}

      {/* Row 1: KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {loading ? (
            <>
              <Skeleton className="h-[112px] rounded-xl" />
              <Skeleton className="h-[112px] rounded-xl" />
              <Skeleton className="h-[112px] rounded-xl" />
            </>
          ) : (
            <>
              <StatTile
                label="Total Leads"
                value={(data?.metrics.totalLeads ?? 0).toLocaleString()}
                subtext={`${total30.toLocaleString()} in last 30 days`}
                href="/admin/leads"
                actionLabel="Leads"
                icon={<Users className="size-4" strokeWidth={1.5} aria-hidden="true" />}
              />
              <StatTile
                label="Today's Leads"
                value={todayCount.toLocaleString()}
                subtext={`${weeklyPace.toLocaleString()} in last 7 days`}
                delta={
                  deltaPct !== null
                    ? {
                        value: `${deltaPct >= 0 ? "+" : ""}${deltaPct}% vs daily avg`,
                        positive: deltaPct >= 0,
                      }
                    : undefined
                }
                href="/admin/leads"
                actionLabel="Today"
                icon={<TrendingUp className="size-4" strokeWidth={1.5} aria-hidden="true" />}
              />
              <StatTile
                label="Active Partners"
                value={(data?.metrics.activePartnersCount ?? 0).toLocaleString()}
                subtext="Live partner landing pages"
                href="/admin/partners"
                actionLabel="Partners"
                icon={<UserCheck className="size-4" strokeWidth={1.5} aria-hidden="true" />}
              />
            </>
          )}
      </div>

      {/* Row 2: trend chart + leaderboard */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card className="flex h-full flex-col justify-between">
            <CardHeader
              title="Leads Over Time"
              description={`Daily registrations across all partners (${range.toUpperCase()})`}
            />
            <div className="mt-5">
              {loading ? (
                <Skeleton className="h-[280px] rounded-xl" />
              ) : (
                <PortalAreaChart
                  data={chartData}
                  seriesLabel="Daily leads"
                  height={280}
                  emptyTitle="No lead submissions yet"
                  emptyDescription="No lead submissions were recorded in this period."
                />
              )}
            </div>
          </Card>
        </div>
        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader
              title="Top Partners by Leads"
              description={`Highest performing referral partners (${range.toUpperCase()})`}
              actionLabel="Manage Partners"
              actionHref="/admin/partners"
            />
            {loading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !data?.partnerBreakdown || data.partnerBreakdown.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No partner data yet"
                  description="Partner attribution breakdown appears once leads arrive."
                  icon={<Activity className="size-5" strokeWidth={1.5} aria-hidden="true" />}
                  bare
                />
              </div>
            ) : (
              <div className="mt-4 divide-y divide-stone-border">
                {data.partnerBreakdown.map((p, i) => (
                  <div key={p.slug} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums ${
                          i === 0 ? "bg-blue-signal text-white" : "bg-stone-canvas text-warm-gray"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink-black">{p.name}</div>
                        <div className="truncate font-mono text-xs text-warm-gray">/{p.slug}</div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-medium text-ink-black tabular-nums">
                        {p.count.toLocaleString()} leads
                      </div>
                      <div className="text-xs text-warm-gray tabular-nums">{p.sharePct}% of total</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Row 3: audience mix */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <BreakdownCard
          title="Trading Capital"
          subtitle="Declared investment range"
          loading={loading}
          icon={<Wallet className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          items={(data?.capitalBreakdown ?? []).map((c) => ({ label: c.capital, count: c.count }))}
        />
        <BreakdownCard
          title="Profession"
          subtitle="Declared background"
          loading={loading}
          icon={<Briefcase className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          items={(data?.professionBreakdown ?? []).map((p) => ({ label: p.profession, count: p.count }))}
        />
        <BreakdownCard
          title="Top Countries"
          subtitle="Geography"
          loading={loading}
          icon={<Globe className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          items={(data?.countryBreakdown ?? []).map((c) => ({ label: c.country, count: c.count }))}
        />
        <BreakdownCard
          title="Top States"
          subtitle="Where leads are in India"
          loading={loading}
          icon={<MapPin className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          items={(data?.stateBreakdown ?? []).map((s) => ({ label: s.state, count: s.count }))}
        />
        <BreakdownCard
          title="Trading Experience"
          subtitle="Declared level"
          loading={loading}
          icon={<GraduationCap className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          items={(data?.experienceBreakdown ?? []).map((e) => ({ label: e.experience, count: e.count }))}
        />
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  subtitle,
  icon,
  items,
  loading,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: { label: string; count: number }[];
  loading: boolean;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Card className="flex flex-col">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-wash text-blue-signal">
          {icon}
        </span>
        <div className="min-w-0">
          <h4 className="truncate text-[15px] font-semibold text-ink-black">{title}</h4>
          <p className="text-xs text-warm-gray">{subtitle}</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="mt-6 text-center text-xs text-warm-gray">No data yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-ink-black" title={item.label}>
                  {item.label}
                </span>
                <span className="shrink-0 font-medium text-ink-black tabular-nums">{item.count.toLocaleString()}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-blue-wash">
                <div
                  style={{ width: `${Math.max(8, Math.round((item.count / max) * 100))}%` }}
                  className="h-full rounded-full bg-blue-signal"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
