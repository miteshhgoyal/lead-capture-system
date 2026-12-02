"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Briefcase,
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
  MultiSegmentProgress,
  PageHeader,
  SegmentedControl,
  Skeleton,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { PortalAreaChart, PortalBarChart } from "@/components/portal/PortalCharts";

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
  overTime: { date: string; count: number }[];
}

const RANGE_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
] as const;

export default function AdminOverviewPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [range, setRange] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (r: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stats?range=${r}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to load dashboard stats");
      }
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats(range);
  }, [fetchStats, range]);

  const chartData = (data?.overTime ?? []).map((d) => ({
    label: d.date.slice(5),
    fullLabel: d.date,
    value: d.count,
  }));

  const statusItems = [
    { key: "new", label: "New Leads", tone: "primary" as const, dotClass: "bg-primary-600" },
    { key: "contacted", label: "Contacted", tone: "warn" as const, dotClass: "bg-warn" },
    { key: "joined", label: "Joined Webinar", tone: "up" as const, dotClass: "bg-up" },
    { key: "not-interested", label: "Not Interested", tone: "down" as const, dotClass: "bg-down" },
  ];

  const statusTotal = data?.metrics.totalLeads || 1;
  const total30 = data?.metrics.last30DaysLeads ?? 0;
  const weeklyPace = data?.metrics.last7DaysLeads ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Overview"
        description="Live lead acquisition performance, partner activity, and pipeline conversion insights."
      >
        <SegmentedControl
          value={range}
          onChange={setRange}
          items={RANGE_OPTIONS}
        />
        <Link
          href="/admin/leads"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-primary-200/80 bg-primary-50 px-4 text-xs font-semibold text-primary-700 transition hover:bg-primary-100"
        >
          View All Leads
        </Link>
      </PageHeader>

      {error && !loading && (
        <ErrorState message={error} onRetry={() => void fetchStats(range)} />
      )}

      {/* Row 1: 12-Col Bento — Left 3 Stacked KPI Cards + Right Primary Chart Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          {loading ? (
            <>
              <Skeleton className="h-[132px] rounded-2xl" />
              <Skeleton className="h-[132px] rounded-2xl" />
              <Skeleton className="h-[132px] rounded-2xl" />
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
                value={(data?.metrics.todayLeads ?? 0).toLocaleString()}
                subtext={`${weeklyPace.toLocaleString()} in last 7 days`}
                delta={
                  weeklyPace > 0
                    ? {
                        value: `${Math.round(((data?.metrics.todayLeads ?? 0) / Math.max(1, weeklyPace / 7)) * 100)}% vs daily avg`,
                        positive: (data?.metrics.todayLeads ?? 0) >= weeklyPace / 7,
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

        <div className="lg:col-span-8">
          <Card className="flex h-full flex-col justify-between">
            <CardHeader
              title="Leads Over Time"
              description={`Daily submissions across all partners (${range.toUpperCase()})`}
              action={
                <SegmentedControl
                  value={range}
                  onChange={setRange}
                  items={RANGE_OPTIONS}
                />
              }
            />
            <div className="mt-5">
              {loading ? (
                <Skeleton className="h-[280px] rounded-xl" />
              ) : (
                <PortalBarChart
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
      </div>

      {/* Row 2: 2-Column Row — Area Trend Chart + Leads by Status */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="h-full">
            <CardHeader
              title="Acquisition Velocity"
              description="Cumulative submission curve with interactive daily inspection"
              actionLabel="Leads"
              actionHref="/admin/leads"
            />
            <div className="mt-5">
              {loading ? (
                <Skeleton className="h-[220px] rounded-xl" />
              ) : (
                <PortalAreaChart data={chartData} seriesLabel="Submissions" height={220} />
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="flex h-full flex-col justify-between">
            <div>
              <CardHeader
                title="Leads by Status"
                description="Pipeline conversion distribution"
                actionLabel="Manage"
                actionHref="/admin/leads"
              />

              {loading ? (
                <div className="mt-6 space-y-4">
                  <Skeleton className="h-3 w-full rounded-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <MultiSegmentProgress
                    segments={statusItems.map((s) => ({
                      label: s.label,
                      value: data?.statusBreakdown.find((x) => x.status === s.key)?.count ?? 0,
                      tone: s.tone,
                    }))}
                  />

                  <div className="space-y-3">
                    {statusItems.map((s) => {
                      const count = data?.statusBreakdown.find((x) => x.status === s.key)?.count ?? 0;
                      const pct = Math.round((count / statusTotal) * 100);
                      return (
                        <div key={s.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-2 font-medium text-ink">
                              <span className={`size-2 rounded-full ${s.dotClass}`} aria-hidden="true" />
                              {s.label}
                            </span>
                            <span className="font-semibold text-mute tabular-nums">
                              {count.toLocaleString()} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-alt">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-full ${s.dotClass}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3 text-xs text-mute">
              <span>Total pipeline volume</span>
              <span className="font-semibold text-ink tabular-nums">
                {(data?.metrics.totalLeads ?? 0).toLocaleString()} leads
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Row 3: Full-Width Top Partners & Audience Breakdown Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Card className="h-full">
            <CardHeader
              title="Top Partners by Leads"
              description="Highest performing referral partners"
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
                />
              </div>
            ) : (
              <div className="mt-4 divide-y divide-hairline">
                {data.partnerBreakdown.map((p, i) => (
                  <div key={p.slug} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-semibold text-primary-700 tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-ink">{p.name}</div>
                        <div className="truncate font-mono text-xs text-mute">/{p.slug}</div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold text-ink tabular-nums">
                        {p.count.toLocaleString()} leads
                      </div>
                      <div className="text-xs text-mute tabular-nums">{p.sharePct}% share</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-6">
          <BreakdownCard
            title="Trading Capital"
            subtitle="Declared range"
            loading={loading}
            icon={<Wallet className="size-4" strokeWidth={1.5} aria-hidden="true" />}
            items={(data?.capitalBreakdown ?? []).map((c) => ({ label: c.capital, count: c.count }))}
          />
          <BreakdownCard
            title="Profession"
            subtitle="Background"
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
        </div>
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
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
          {icon}
        </span>
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-ink">{title}</h4>
          <p className="text-xs text-mute">{subtitle}</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="mt-6 text-center text-xs text-mute">No data yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-ink-body" title={item.label}>
                  {item.label}
                </span>
                <span className="shrink-0 font-semibold text-ink tabular-nums">{item.count.toLocaleString()}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-alt">
                <div
                  style={{ width: `${Math.max(8, Math.round((item.count / max) * 100))}%` }}
                  className="h-full rounded-full bg-primary-400"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
