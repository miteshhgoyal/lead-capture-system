"use client";

import { useId, useState } from "react";
import { ChartColumn } from "lucide-react";
import { EmptyState } from "@/components/admin/AdminPrimitives";

export interface ChartDatum {
  label: string;
  fullLabel?: string;
  value: number;
  secondary?: number;
  detail?: string;
}

export interface StackedDatum {
  label: string;
  fullLabel?: string;
  segments: { key: string; label: string; value: number; color: string }[];
}

function niceMax(rawMax: number): number {
  if (rawMax <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const norm = rawMax / pow;
  if (norm <= 1.2) return Math.ceil(1.2 * pow);
  if (norm <= 2) return 2 * pow;
  if (norm <= 5) return 5 * pow;
  return 10 * pow;
}

function formatTick(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 10_000 ? 0 : 1)}K`;
  return String(Math.round(v));
}

/**
 * Primary monochrome-blue bar chart with light dashed gridlines, rounded bar tops,
 * dark hover tooltip, and bottom dot legend.
 */
export function PortalBarChart({
  data,
  seriesLabel = "Submissions",
  height = 240,
  emptyTitle = "No chart data yet",
  emptyDescription = "Activity will appear here once submissions arrive in this range.",
}: {
  data: ChartDatum[];
  seriesLabel?: string;
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} icon={<ChartColumn className="size-5" strokeWidth={1.5} aria-hidden="true" />} bare />;
  }

  const maxVal = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const ticks = [maxVal, Math.round(maxVal * 0.66), Math.round(maxVal * 0.33), 0];
  const labelEvery = data.length > 18 ? Math.ceil(data.length / 7) : data.length > 10 ? 2 : 1;

  return (
    <div className="space-y-4">
      <div className="relative flex gap-3" style={{ height }}>
        {/* Y-Axis Tick Labels */}
        <div className="flex flex-col justify-between pb-6 text-right text-xs text-mute tabular-nums">
          {ticks.map((t, i) => (
            <span key={i} className="leading-none">
              {formatTick(t)}
            </span>
          ))}
        </div>

        {/* Plot + X-Axis Column */}
        <div className="relative flex min-w-0 flex-1 flex-col">
          {/* Plot Box */}
          <div className="relative min-h-0 flex-1">
            {/* Dashed Horizontal Gridlines */}
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
              {ticks.map((_, i) => (
                <div key={i} className="w-full border-b border-dashed border-hairline" />
              ))}
            </div>

            {/* Bars */}
            <div className="relative z-10 flex h-full items-end gap-1.5 pt-1">
              {data.map((d, i) => {
                const pct = Math.max(d.value > 0 ? 4 : 0, Math.round((d.value / maxVal) * 100));
                const isHover = hovered === i;
                const alignClass =
                  i <= 1
                    ? "left-0"
                    : i >= data.length - 2
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";
                const showLabel =
                  i === 0 ||
                  i === data.length - 1 ||
                  (i % labelEvery === 0 &&
                    i >= Math.ceil(labelEvery * 0.5) &&
                    data.length - 1 - i >= Math.ceil(labelEvery * 0.6));
                const tickPosClass =
                  i === 0
                    ? "left-0"
                    : i === data.length - 1
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";

                return (
                  <div
                    key={`${d.label}-${i}`}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    className="group relative flex h-full min-w-[8px] flex-1 flex-col items-center justify-end"
                  >
                    {isHover && (
                      <div
                        className={`pointer-events-none absolute ${
                          d.detail ? "-top-14" : "-top-10"
                        } ${alignClass} z-30 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-card shadow-popover`}
                      >
                        <div>
                          <span className="text-card/75">{d.fullLabel ?? d.label}:</span>{" "}
                          <span className="font-semibold tabular-nums">{d.value.toLocaleString()}</span>
                        </div>
                        {d.detail && (
                          <div className="mt-0.5 text-[11px] text-card/75">{d.detail}</div>
                        )}
                      </div>
                    )}
                    <div className="flex h-full w-full items-end justify-center px-[1px]">
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-7 rounded-t-md transition-colors duration-150 ${
                          isHover ? "bg-primary-700" : "bg-primary-600 hover:bg-primary-700"
                        }`}
                      />
                    </div>
                    {showLabel && (
                      <span
                        className={`pointer-events-none absolute top-full mt-1.5 whitespace-nowrap text-[11px] leading-none text-mute tabular-nums ${tickPosClass}`}
                      >
                        {d.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dedicated 24px X-Axis strip below bottom gridline */}
          <div className="h-6 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Bottom Dot Legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-3 text-xs text-mute">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary-600" aria-hidden="true" />
          {seriesLabel}
        </span>
      </div>
    </div>
  );
}

/**
 * Smooth SVG area/line chart with primary-500 20% -> 0% gradient fill,
 * optional secondary comparison series (monochrome slate), dashed gridlines,
 * crosshair line, and dark rounded tooltip.
 */
export function PortalAreaChart({
  data,
  seriesLabel = "Trend",
  secondaryLabel,
  height = 220,
  valueFormatter,
  tickFormatter,
  emptyTitle = "No trend data yet",
  emptyDescription = "Activity over multiple days appears here once recorded.",
}: {
  data: ChartDatum[];
  seriesLabel?: string;
  secondaryLabel?: string;
  height?: number;
  valueFormatter?: (v: number) => string;
  tickFormatter?: (v: number) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={<ChartColumn className="size-5" strokeWidth={1.5} aria-hidden="true" />}
        bare
      />
    );
  }

  const hasSecondary = Boolean(secondaryLabel && data.some((d) => typeof d.secondary === "number"));
  const fmtVal = valueFormatter ?? ((v: number) => v.toLocaleString());
  const fmtTick = tickFormatter ?? formatTick;

  const maxVal = niceMax(Math.max(1, ...data.flatMap((d) => [d.value, d.secondary ?? 0])));
  const w = 600;
  const h = 180;
  const padX = 10;
  const padY = 12;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const pts = data.map((d, i) => {
    const x = data.length === 1 ? w / 2 : padX + (i / (data.length - 1)) * innerW;
    const y = padY + innerH - (d.value / maxVal) * innerH;
    const secVal = d.secondary ?? 0;
    const secY = padY + innerH - (secVal / maxVal) * innerH;
    return { x, y, secY, secVal, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const secLinePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.secY.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padY + innerH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padY + innerH).toFixed(1)} Z`;
  const activePt = hoverIdx !== null ? pts[hoverIdx] : null;
  const ticks = [maxVal, Math.round(maxVal / 2), 0];
  const tooltipLeftPct = activePt ? Math.min(82, Math.max(18, (activePt.x / w) * 100)) : 50;

  return (
    <div className="space-y-4">
      <div className="relative flex gap-3" style={{ height }}>
        <div className="flex flex-col justify-between pb-6 text-right text-xs text-mute tabular-nums">
          {ticks.map((t, i) => (
            <span key={i} className="leading-none">
              {fmtTick(t)}
            </span>
          ))}
        </div>

        <div className="relative flex-1 min-w-0">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            preserveAspectRatio="none"
            className="h-[calc(100%-24px)] w-full overflow-visible"
            role="img"
            aria-label={hasSecondary ? `${seriesLabel} and ${secondaryLabel} trend chart` : `${seriesLabel} area chart`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary-500)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--primary-500)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Light dashed gridlines */}
            {[0, 0.5, 1].map((r, i) => {
              const y = padY + r * innerH;
              return (
                <line
                  key={i}
                  x1={padX}
                  x2={w - padX}
                  y1={y}
                  y2={y}
                  stroke="var(--hairline)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Area fill */}
            {pts.length > 1 && <path d={areaPath} fill={`url(#${gradId})`} />}

            {/* Primary Line */}
            {pts.length > 1 ? (
              <path
                d={linePath}
                fill="none"
                stroke="var(--primary-600)"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ) : (
              <circle cx={pts[0].x} cy={pts[0].y} r="4.5" fill="var(--primary-600)" stroke="var(--card)" strokeWidth="2" />
            )}

            {/* Secondary Line (e.g. partner share) */}
            {hasSecondary &&
              (pts.length > 1 ? (
                <path
                  d={secLinePath}
                  fill="none"
                  stroke="var(--mute)"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : (
                <circle cx={pts[0].x} cy={pts[0].secY} r="4.5" fill="var(--mute)" stroke="var(--card)" strokeWidth="2" />
              ))}

            {/* Crosshair & active dots */}
            {activePt && (
              <>
                <line
                  x1={activePt.x}
                  x2={activePt.x}
                  y1={padY}
                  y2={padY + innerH}
                  stroke="var(--primary-300)"
                  strokeDasharray="3 3"
                  strokeWidth="1.25"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={activePt.x} cy={activePt.y} r="4.5" fill="var(--primary-600)" stroke="var(--card)" strokeWidth="2" />
                {hasSecondary && (
                  <circle cx={activePt.x} cy={activePt.secY} r="4.5" fill="var(--mute)" stroke="var(--card)" strokeWidth="2" />
                )}
              </>
            )}

            {/* Invisible hover columns */}
            {pts.map((p, i) => {
              const colW = innerW / Math.max(1, pts.length);
              return (
                <rect
                  key={i}
                  x={p.x - colW / 2}
                  y={0}
                  width={colW}
                  height={h}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              );
            })}
          </svg>

          {/* Floating Dark Tooltip */}
          {activePt && (
            <div
              className="pointer-events-none absolute top-1 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-card shadow-popover"
              style={{ left: `${tooltipLeftPct}%` }}
            >
              {hasSecondary ? (
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-card/70">{activePt.fullLabel ?? activePt.label}</div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-card/85">
                      <span className="size-1.5 rounded-full bg-primary-400" aria-hidden="true" />
                      {seriesLabel}
                    </span>
                    <span className="font-semibold tabular-nums">{fmtVal(activePt.value)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-card/85">
                      <span className="size-1.5 rounded-full bg-card/65" aria-hidden="true" />
                      {secondaryLabel}
                    </span>
                    <span className="font-semibold tabular-nums">{fmtVal(activePt.secVal)}</span>
                  </div>
                </div>
              ) : (
                <>
                  <span className="text-card/75">{activePt.fullLabel ?? activePt.label}:</span>{" "}
                  <span className="font-semibold tabular-nums">{fmtVal(activePt.value)}</span>
                </>
              )}
            </div>
          )}

          {/* X-axis endpoints */}
          <div className="mt-1 flex items-center justify-between text-[11px] text-mute tabular-nums">
            <span>{data[0]?.label}</span>
            {data.length > 2 && <span>{data[Math.floor(data.length / 2)]?.label}</span>}
            {data.length > 1 && <span>{data[data.length - 1]?.label}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 border-t border-hairline pt-3 text-xs text-mute">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary-600" aria-hidden="true" />
          {seriesLabel}
        </span>
        {hasSecondary && (
          <span className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-mute" aria-hidden="true" />
            {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Stacked bar chart (e.g. AutoDM Sent / Failed / Skipped) with dashed gridlines,
 * dark hover tooltip, and bottom dot legend.
 */
export function PortalStackedBarChart({
  data,
  legend,
  height = 200,
  emptyTitle = "No activity in this period",
  emptyDescription = "Activity in the selected window appears here.",
}: {
  data: StackedDatum[];
  legend: { key: string; label: string; colorClass: string }[];
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={<ChartColumn className="size-5" strokeWidth={1.5} aria-hidden="true" />}
        bare
      />
    );
  }

  const maxVal = niceMax(
    Math.max(
      1,
      ...data.map((d) => d.segments.reduce((s, seg) => s + seg.value, 0))
    )
  );
  const ticks = [maxVal, Math.round(maxVal / 2), 0];

  return (
    <div className="space-y-4">
      <div className="relative flex gap-3" style={{ height }}>
        <div className="flex flex-col justify-between pb-6 text-right text-xs text-mute tabular-nums">
          {ticks.map((t, i) => (
            <span key={i} className="leading-none">
              {formatTick(t)}
            </span>
          ))}
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
              {ticks.map((_, i) => (
                <div key={i} className="w-full border-b border-dashed border-hairline" />
              ))}
            </div>

            <div className="relative z-10 flex h-full items-end gap-1 pt-1" role="img" aria-label="Stacked bar chart">
              {data.map((d, i) => {
                const total = d.segments.reduce((s, seg) => s + seg.value, 0);
                const pct = total > 0 ? Math.max(4, Math.round((total / maxVal) * 100)) : 0;
                const isHover = hovered === i;
                const alignClass =
                  i <= 1
                    ? "left-0"
                    : i >= data.length - 2
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2";
                return (
                  <div
                    key={`${d.label}-${i}`}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    className="relative flex h-full min-w-[6px] flex-1 flex-col items-center justify-end"
                  >
                    {isHover && (
                      <div
                        className={`pointer-events-none absolute -top-11 ${alignClass} z-30 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-card shadow-popover`}
                      >
                        <span className="font-semibold">{d.fullLabel ?? d.label}</span>
                        {" · "}
                        {d.segments.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(", ")}
                      </div>
                    )}
                    <div
                      style={{ height: `${pct}%` }}
                      className="flex w-full max-w-6 flex-col-reverse overflow-hidden rounded-t-md"
                    >
                      {d.segments.map((s) =>
                        s.value > 0 ? (
                          <div key={s.key} className={s.color} style={{ flex: s.value }} />
                        ) : null
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex h-6 shrink-0 items-center justify-between pt-1.5 text-[11px] leading-none text-mute tabular-nums">
            <span>{data[0]?.label}</span>
            {data.length > 2 && <span>{data[Math.floor(data.length / 2)]?.label}</span>}
            {data.length > 1 && <span>{data[data.length - 1]?.label}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-3 text-xs text-mute">
        {legend.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2">
            <span className={`size-2 rounded-full ${item.colorClass}`} aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
