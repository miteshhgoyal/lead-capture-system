"use client";

import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import {
  Card,
  CardHeader,
  EmptyState,
  MultiSegmentProgress,
  SegmentedControl,
} from "@/components/admin/AdminPrimitives";
import {
  PortalBarChart,
  PortalStackedBarChart,
  type ChartDatum,
  type StackedDatum,
} from "@/components/portal/PortalCharts";

export interface PartnerDailyLeadsPoint {
  date: string;
  total: number;
  new: number;
  contacted: number;
  joined: number;
  notInterested: number;
}

export interface PartnerStatusSummary {
  new: number;
  contacted: number;
  joined: number;
  notInterested: number;
  total: number;
}

export interface PartnerCapitalItem {
  label: string;
  count: number;
}

type RangeKey = "7d" | "30d" | "90d" | "all";
type ChartMode = "total" | "status";

const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
];

const MODE_OPTIONS: { value: ChartMode; label: string }[] = [
  { value: "total", label: "Total" },
  { value: "status", label: "By status" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function diffDays(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split("-").map(Number);
  const [y2, m2, d2] = toKey.split("-").map(Number);
  return Math.round((Date.UTC(y2, (m2 || 1) - 1, d2 || 1) - Date.UTC(y1, (m1 || 1) - 1, d1 || 1)) / 86_400_000);
}

function formatDayLabel(dateKey: string, withYear = false): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const mon = MONTHS[(m || 1) - 1] ?? "";
  return withYear ? `${d} ${mon} ${y}` : `${d} ${mon}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const mon = MONTHS[(m || 1) - 1] ?? "";
  return `${mon} ${String(y).slice(-2)}`;
}

function statusDetailText(
  p: { new: number; contacted: number; joined: number; notInterested: number },
  includeStatus: boolean
): string | undefined {
  if (!includeStatus) return undefined;
  const parts: string[] = [];
  if (p.new > 0) parts.push(`${p.new} new`);
  if (p.contacted > 0) parts.push(`${p.contacted} contacted`);
  if (p.joined > 0) parts.push(`${p.joined} joined`);
  if (p.notInterested > 0) parts.push(`${p.notInterested} not interested`);
  return parts.length ? parts.join(" · ") : undefined;
}

const STATUS_META = [
  { key: "new" as const, label: "New", tone: "primary" as const, dotClass: "bg-blue-signal" },
  { key: "contacted" as const, label: "Contacted", tone: "warn" as const, dotClass: "bg-warm-gray" },
  { key: "joined" as const, label: "Joined", tone: "up" as const, dotClass: "bg-soot" },
  { key: "notInterested" as const, label: "Not interested", tone: "down" as const, dotClass: "bg-down" },
];

const CAPITAL_DOTS = ["bg-blue-signal", "bg-soot", "bg-blue-wash", "bg-warm-gray", "bg-stone-muted"] as const;

export function PartnerLeadsInsights({
  points,
  statusSummary,
  payingCustomers,
  capitalBreakdown,
  experienceBreakdown = [],
  stateBreakdown = [],
  todayKey,
}: {
  points: PartnerDailyLeadsPoint[];
  statusSummary: PartnerStatusSummary;
  payingCustomers: number | null;
  capitalBreakdown: PartnerCapitalItem[];
  experienceBreakdown?: PartnerCapitalItem[];
  stateBreakdown?: PartnerCapitalItem[];
  todayKey: string;
}) {
  const hasCallStatuses =
    statusSummary.contacted > 0 || statusSummary.joined > 0 || statusSummary.notInterested > 0;

  const start30Key = shiftDateKey(todayKey, -29);
  const hasRecent30 = points.some((p) => p.date >= start30Key && p.total > 0);
  const [range, setRange] = useState<RangeKey>(() =>
    points.length > 0 && !hasRecent30 ? "all" : "30d"
  );
  const [mode, setMode] = useState<ChartMode>("total");

  const { barData, stackedData, periodStatus } = useMemo(() => {
    const emptyStatus: PartnerStatusSummary = {
      new: 0,
      contacted: 0,
      joined: 0,
      notInterested: 0,
      total: 0,
    };

    if (!points.length) {
      return { barData: [] as ChartDatum[], stackedData: [] as StackedDatum[], periodStatus: emptyStatus };
    }

    const byDay = new Map(points.map((p) => [p.date, p]));
    const buckets: {
      label: string;
      fullLabel: string;
      total: number;
      new: number;
      contacted: number;
      joined: number;
      notInterested: number;
    }[] = [];

    if (range !== "all") {
      const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      const fromKey = shiftDateKey(todayKey, -(days - 1));
      for (let i = 0; i < days; i++) {
        const key = shiftDateKey(fromKey, i);
        const hit = byDay.get(key);
        buckets.push({
          label: formatDayLabel(key),
          fullLabel: formatDayLabel(key, true),
          total: hit?.total ?? 0,
          new: hit?.new ?? 0,
          contacted: hit?.contacted ?? 0,
          joined: hit?.joined ?? 0,
          notInterested: hit?.notInterested ?? 0,
        });
      }
    } else {
      const firstKey = points[0].date;
      const endKey = points[points.length - 1].date > todayKey ? points[points.length - 1].date : todayKey;
      const span = Math.max(0, diffDays(firstKey, endKey));

      if (span <= 90) {
        for (let i = 0; i <= span; i++) {
          const key = shiftDateKey(firstKey, i);
          const hit = byDay.get(key);
          buckets.push({
            label: formatDayLabel(key),
            fullLabel: formatDayLabel(key, true),
            total: hit?.total ?? 0,
            new: hit?.new ?? 0,
            contacted: hit?.contacted ?? 0,
            joined: hit?.joined ?? 0,
            notInterested: hit?.notInterested ?? 0,
          });
        }
      } else {
        const byMonth = new Map<string, PartnerDailyLeadsPoint>();
        const [sy, sm] = firstKey.split("-").map(Number);
        const [ey, em] = endKey.split("-").map(Number);
        let cy = sy;
        let cm = sm;
        while (cy < ey || (cy === ey && cm <= em)) {
          const mk = `${cy}-${String(cm).padStart(2, "0")}`;
          byMonth.set(mk, { date: mk, total: 0, new: 0, contacted: 0, joined: 0, notInterested: 0 });
          cm += 1;
          if (cm > 12) {
            cm = 1;
            cy += 1;
          }
        }
        for (const p of points) {
          const mk = p.date.slice(0, 7);
          const cur = byMonth.get(mk) ?? { date: mk, total: 0, new: 0, contacted: 0, joined: 0, notInterested: 0 };
          cur.total += p.total;
          cur.new += p.new;
          cur.contacted += p.contacted;
          cur.joined += p.joined;
          cur.notInterested += p.notInterested;
          byMonth.set(mk, cur);
        }
        for (const [mk, v] of [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
          const mLabel = formatMonthLabel(mk);
          buckets.push({
            label: mLabel,
            fullLabel: mLabel,
            total: v.total,
            new: v.new,
            contacted: v.contacted,
            joined: v.joined,
            notInterested: v.notInterested,
          });
        }
      }
    }

    const summary = buckets.reduce(
      (acc, b) => ({
        total: acc.total + b.total,
        new: acc.new + b.new,
        contacted: acc.contacted + b.contacted,
        joined: acc.joined + b.joined,
        notInterested: acc.notInterested + b.notInterested,
      }),
      emptyStatus
    );

    if (summary.total === 0) {
      return { barData: [] as ChartDatum[], stackedData: [] as StackedDatum[], periodStatus: emptyStatus };
    }

    const bar: ChartDatum[] = buckets.map((b) => ({
      label: b.label,
      fullLabel: b.fullLabel,
      value: b.total,
      detail: statusDetailText(b, hasCallStatuses),
    }));

    const stacked: StackedDatum[] = buckets.map((b) => ({
      label: b.label,
      fullLabel: b.fullLabel,
      segments: [
        { key: "new", label: "New", value: b.new, color: "bg-blue-signal" },
        { key: "contacted", label: "Contacted", value: b.contacted, color: "bg-warm-gray" },
        { key: "joined", label: "Joined", value: b.joined, color: "bg-soot" },
        { key: "notInterested", label: "Not interested", value: b.notInterested, color: "bg-down" },
      ],
    }));

    return { barData: bar, stackedData: stacked, periodStatus: summary };
  }, [points, range, todayKey, hasCallStatuses]);

  const activeStatus = range === "all" && statusSummary.total > 0 ? statusSummary : periodStatus;
  const statusTotal = activeStatus.total || 1;
  const paid = Math.min(statusSummary.total, Math.max(0, payingCustomers ?? 0));
  const unpaid = Math.max(0, statusSummary.total - paid);
  const convTotal = statusSummary.total || 1;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Daily Leads Chart */}
      <div className="lg:col-span-7">
        <Card className="flex h-full flex-col justify-between">
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-display text-[18px] font-normal tracking-[-0.017em] text-ink-black">Leads over time</h3>
                <p className="mt-1 text-[13px] text-warm-gray">
                  {periodStatus.total > 0
                    ? `${periodStatus.total.toLocaleString()} leads in selected window · hover bars to inspect each date`
                    : "Daily registrations attributed to your page"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {hasCallStatuses && (
                  <SegmentedControl value={mode} onChange={setMode} items={MODE_OPTIONS} />
                )}
                <SegmentedControl value={range} onChange={setRange} items={RANGE_OPTIONS} />
              </div>
            </div>

            <div className="mt-5">
              {hasCallStatuses && mode === "status" ? (
                <PortalStackedBarChart
                  data={stackedData}
                  legend={STATUS_META.map((s) => ({
                    key: s.key,
                    label: s.label,
                    colorClass: s.dotClass,
                  }))}
                  height={240}
                  emptyTitle={points.length ? "No leads in this period" : "No leads yet"}
                  emptyDescription={
                    points.length
                      ? "Switch the window above to view earlier lead activity."
                      : "Share your public link above to start tracking daily leads."
                  }
                />
              ) : (
                <PortalBarChart
                  data={barData}
                  seriesLabel="Daily leads"
                  height={240}
                  emptyTitle={points.length ? "No leads in this period" : "No leads yet"}
                  emptyDescription={
                    points.length
                      ? "Switch the window above to view earlier lead activity."
                      : "Share your public link above to start tracking daily leads."
                  }
                />
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Real Conversion & Audience Breakdown */}
      <div className="lg:col-span-5">
        <Card className="flex h-full flex-col justify-between">
          <div>
            <CardHeader
              title={hasCallStatuses ? "Leads by status" : "Lead conversion & profile"}
              description={
                hasCallStatuses
                  ? range === "all"
                    ? "Pipeline stage across all leads"
                    : `Pipeline stage (${range.toUpperCase()} window)`
                  : "Payment conversion and declared capital range"
              }
              actionLabel="View all"
              actionHref="/partner/portal/leads"
            />

            {statusSummary.total === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No leads yet"
                  description="Conversion and audience stats appear once leads sign up through your link."
                  icon={<Users className="size-5" strokeWidth={1.5} aria-hidden="true" />}
                  bare
                />
              </div>
            ) : hasCallStatuses ? (
              activeStatus.total === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No leads in this period"
                    description="Switch the window above to inspect status counts."
                    icon={<Users className="size-5" strokeWidth={1.5} aria-hidden="true" />}
                    bare
                  />
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <MultiSegmentProgress
                    segments={STATUS_META.map((s) => ({
                      label: s.label,
                      value: activeStatus[s.key],
                      tone: s.tone,
                    }))}
                  />
                  <div className="space-y-3">
                    {STATUS_META.map((s) => {
                      const count = activeStatus[s.key];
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
                            <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${s.dotClass}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              <div className="mt-5 space-y-5">
                {payingCustomers !== null && (
                  <div className="space-y-3">
                    <MultiSegmentProgress
                      segments={[
                        { label: "Paying customers", value: paid, tone: "up" },
                        { label: "Registered leads", value: unpaid, tone: "primary" },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center justify-between rounded-[6px] border border-stone-border bg-stone-canvas px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-black">
                          <span className="size-2 rounded-full bg-soot" aria-hidden="true" />
                          Paid
                        </span>
                        <span className="font-medium text-ink-black tabular-nums">
                          {paid.toLocaleString()} ({Math.round((paid / convTotal) * 100)}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-[6px] border border-stone-border bg-stone-canvas px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-black">
                          <span className="size-2 rounded-full bg-blue-signal" aria-hidden="true" />
                          Free
                        </span>
                        <span className="font-medium text-ink-black tabular-nums">
                          {unpaid.toLocaleString()} ({Math.round((unpaid / convTotal) * 100)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <BreakdownList title="Declared trading capital" items={capitalBreakdown} />
                <BreakdownList title="Trading experience" items={experienceBreakdown} />
                <BreakdownList title="Top states" items={stateBreakdown} />
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3 text-xs text-mute">
            <span>All-time leads</span>
            <span className="font-semibold text-ink tabular-nums">
              {statusSummary.total.toLocaleString()} total
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function BreakdownList({ title, items }: { title: string; items: PartnerCapitalItem[] }) {
  if (!items.length) return null;
  const total = items.reduce((sum, c) => sum + c.count, 0) || 1;
  return (
    <div className="space-y-3 border-t border-hairline pt-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-mute">{title}</p>
      <div className="space-y-2.5">
        {items.map((c, idx) => {
          const pct = Math.round((c.count / total) * 100);
          const dotClass = CAPITAL_DOTS[idx % CAPITAL_DOTS.length];
          return (
            <div key={c.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-2 font-medium text-ink">
                  <span className={`size-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                  <span className="truncate">{c.label}</span>
                </span>
                <span className="shrink-0 font-semibold text-mute tabular-nums">
                  {c.count.toLocaleString()} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-alt">
                <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${dotClass}`} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
