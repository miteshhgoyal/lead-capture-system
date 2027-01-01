"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  SegmentedControl,
  Skeleton,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { PortalAreaChart } from "@/components/portal/PortalCharts";
import { fmtDate, fmtDay } from "@/lib/app-time";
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

export function LeadsSummary() {
  const [range, setRange] = useState("30d");
  const { data, loading, error, reload } = useApi<StatsData>(`/api/admin/stats?range=${range}`);

  const chartData = (data?.overTime ?? []).map((d) => ({
    label: fmtDay(d.date),
    fullLabel: fmtDate(d.date),
    value: d.count,
  }));

  const total30 = data?.metrics.last30DaysLeads ?? 0;
  const weeklyPace = data?.metrics.last7DaysLeads ?? 0;
  const dailyAvg7 = weeklyPace / 7;
  const todayCount = data?.metrics.todayLeads ?? 0;
  const deltaPct = weeklyPace > 0 ? Math.round(((todayCount - dailyAvg7) / Math.max(1, dailyAvg7)) * 100) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={range}
          onChange={setRange}
          items={RANGE_OPTIONS}
        />
        <Link
          href="/admin/leads"
          className="inline-flex h-7 items-center rounded-[7px] border border-stone-border bg-pure-white px-2.5 text-xs font-semibold text-ink-black transition hover:border-blue-signal hover:text-blue-signal"
        >
          View All Leads
        </Link>
      </div>

      {error && !loading && (
        <ErrorState message={error} onRetry={() => void reload()} />
      )}

      {/* Row 1: KPI strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {loading ? (
            <>
              <Skeleton className="portal-stat h-[76px] rounded-none" />
              <Skeleton className="portal-stat h-[76px] rounded-none" />
              <Skeleton className="portal-stat h-[76px] rounded-none" />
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
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card className="flex h-full flex-col justify-between">
            <CardHeader
              title="Leads Over Time"
            />
            <div className="mt-3">
              {loading ? (
                <Skeleton className="h-[190px]" />
              ) : (
                <PortalAreaChart
                  data={chartData}
                  seriesLabel="Daily leads"
                  height={190}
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
              <div className="mt-2 divide-y divide-stone-border">
                {data.partnerBreakdown.map((p, i) => (
                  <div key={p.slug} className="flex items-center justify-between gap-3 py-1.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded text-xs font-semibold tabular-nums ${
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

      {/* Row 3: audience mix, one breakdown at a time */}
      <Breakdown
        loading={loading}
        groups={[
          { title: "Trading Capital", items: (data?.capitalBreakdown ?? []).map((c) => ({ label: c.capital, count: c.count })) },
          { title: "Profession", items: (data?.professionBreakdown ?? []).map((p) => ({ label: p.profession, count: p.count })) },
          { title: "Top Countries", items: (data?.countryBreakdown ?? []).map((c) => ({ label: c.country, count: c.count })) },
          { title: "Top States", items: (data?.stateBreakdown ?? []).map((s) => ({ label: s.state, count: s.count })) },
          { title: "Trading Experience", items: (data?.experienceBreakdown ?? []).map((e) => ({ label: e.experience, count: e.count })) },
        ]}
      />
    </div>
  );
}

function Breakdown({ groups, loading }: { groups: { title: string; items: { label: string; count: number }[] }[]; loading: boolean }) {
  const [tab, setTab] = useState(groups[0].title);
  const items = groups.find((g) => g.title === tab)?.items ?? [];
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink-black">Breakdown</h3>
        <SegmentedControl value={tab} onChange={setTab} items={groups.map((g) => ({ value: g.title, label: g.title }))} />
      </div>
      {loading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="py-4 text-center text-xs text-warm-gray">No data yet.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {items.map((item) => (
            <li key={item.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3rem] items-center gap-2.5 text-xs">
              <span className="truncate text-ink-black" title={item.label}>
                {item.label}
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-blue-wash">
                <span className="block h-full rounded-full bg-blue-signal" style={{ width: `${Math.round((item.count / max) * 100)}%` }} />
              </span>
              <span className="text-right font-semibold text-ink-black tabular-nums">{item.count.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
