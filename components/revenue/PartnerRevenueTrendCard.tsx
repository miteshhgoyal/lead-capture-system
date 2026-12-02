"use client";

import { useMemo, useState } from "react";
import { Card, CardHeader, SegmentedControl } from "@/components/admin/AdminPrimitives";
import { PortalAreaChart, type ChartDatum } from "@/components/portal/PortalCharts";
import { compactINR, formatINR } from "@/lib/format";
import type { PartnerEarningsPoint } from "@/lib/partner-payments";

type RangeKey = "7d" | "30d" | "90d" | "all";

const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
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
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86_400_000);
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

function formatCurrencyTick(v: number): string {
  if (v === 0) return "₹0";
  return `₹${compactINR(v)}`;
}

export function PartnerRevenueTrendCard({
  points,
  todayKey,
  admin = false,
  actionLabel,
  actionHref,
}: {
  points: PartnerEarningsPoint[];
  todayKey: string;
  admin?: boolean;
  actionLabel?: string;
  actionHref?: string;
}) {
  const start30Key = shiftDateKey(todayKey, -29);
  const hasRecent30 = points.some((p) => p.date >= start30Key && p.revenue > 0);
  const [range, setRange] = useState<RangeKey>(() =>
    points.length > 0 && !hasRecent30 ? "all" : "30d"
  );

  const shareLabel = admin ? "Partner share" : "Your share";

  const { chartData, periodRevenue, periodShare } = useMemo(() => {
    if (!points.length) {
      return { chartData: [] as ChartDatum[], periodRevenue: 0, periodShare: 0 };
    }

    const byDay = new Map(points.map((p) => [p.date, p]));

    if (range !== "all") {
      const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      const fromKey = shiftDateKey(todayKey, -(days - 1));
      let totalRev = 0;
      let totalShare = 0;
      const series: ChartDatum[] = [];

      for (let i = 0; i < days; i++) {
        const key = shiftDateKey(fromKey, i);
        const hit = byDay.get(key);
        const rev = hit?.revenue ?? 0;
        const sh = hit?.share ?? 0;
        totalRev += rev;
        totalShare += sh;
        series.push({
          label: formatDayLabel(key),
          fullLabel: formatDayLabel(key, true),
          value: rev,
          secondary: sh,
        });
      }

      if (totalRev === 0) {
        return { chartData: [] as ChartDatum[], periodRevenue: 0, periodShare: 0 };
      }
      return { chartData: series, periodRevenue: totalRev, periodShare: totalShare };
    }

    // "all" range: use continuous days if span <= 90d, else group cleanly by month
    const firstKey = points[0].date;
    const endKey = points[points.length - 1].date > todayKey ? points[points.length - 1].date : todayKey;
    const span = Math.max(0, diffDays(firstKey, endKey));

    let totalRev = 0;
    let totalShare = 0;

    if (span <= 90) {
      const series: ChartDatum[] = [];
      for (let i = 0; i <= span; i++) {
        const key = shiftDateKey(firstKey, i);
        const hit = byDay.get(key);
        const rev = hit?.revenue ?? 0;
        const sh = hit?.share ?? 0;
        totalRev += rev;
        totalShare += sh;
        series.push({
          label: formatDayLabel(key),
          fullLabel: formatDayLabel(key, true),
          value: rev,
          secondary: sh,
        });
      }
      return { chartData: series, periodRevenue: totalRev, periodShare: totalShare };
    }

    const byMonth = new Map<string, { revenue: number; share: number }>();
    const [sy, sm] = firstKey.split("-").map(Number);
    const [ey, em] = endKey.split("-").map(Number);
    let cy = sy;
    let cm = sm;
    while (cy < ey || (cy === ey && cm <= em)) {
      const mk = `${cy}-${String(cm).padStart(2, "0")}`;
      byMonth.set(mk, { revenue: 0, share: 0 });
      cm += 1;
      if (cm > 12) {
        cm = 1;
        cy += 1;
      }
    }

    for (const p of points) {
      const mk = p.date.slice(0, 7);
      const cur = byMonth.get(mk) ?? { revenue: 0, share: 0 };
      cur.revenue += p.revenue;
      cur.share += p.share;
      byMonth.set(mk, cur);
      totalRev += p.revenue;
      totalShare += p.share;
    }

    const series: ChartDatum[] = [...byMonth.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([mk, v]) => ({
        label: formatMonthLabel(mk),
        fullLabel: formatMonthLabel(mk),
        value: v.revenue,
        secondary: v.share,
      }));

    return { chartData: series, periodRevenue: totalRev, periodShare: totalShare };
  }, [points, range, todayKey]);

  const description =
    periodRevenue > 0
      ? `Total earnings ${formatINR(periodRevenue)} · ${shareLabel} ${formatINR(periodShare)}`
      : `Daily comparison of total earnings and ${shareLabel.toLowerCase()}`;

  return (
    <Card>
      <CardHeader
        title="Earnings & share trend"
        description={description}
        actionLabel={actionLabel}
        actionHref={actionHref}
        action={
          <SegmentedControl
            value={range}
            onChange={setRange}
            items={RANGE_OPTIONS}
          />
        }
      />
      <div className="mt-5">
        <PortalAreaChart
          data={chartData}
          seriesLabel="Total earnings"
          secondaryLabel={shareLabel}
          height={240}
          valueFormatter={formatINR}
          tickFormatter={formatCurrencyTick}
          emptyTitle={points.length ? "No payments in this period" : "No earnings trend yet"}
          emptyDescription={
            points.length
              ? "Try switching the window above to inspect earlier payments."
              : `Total earnings and ${shareLabel.toLowerCase()} appear here once attributed leads pay.`
          }
        />
      </div>
    </Card>
  );
}
