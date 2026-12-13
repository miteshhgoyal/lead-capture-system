"use client";

import { useState, type PointerEvent } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

export interface Milestone {
  step: string;
  label: string;
  clarity: number;
}

/**
 * Catmull-Rom smooth SVG progression curve with interactive scrub,
 * toggleable hairline gridlines, glowing marker halo, and live readout pill.
 */
export function DisciplineCurveCard({
  milestones = NEUTRAL_WIDGET_DEFAULTS.disciplineCurve.milestones,
  eyebrow = NEUTRAL_WIDGET_DEFAULTS.disciplineCurve.eyebrow,
  ariaLabel = NEUTRAL_WIDGET_DEFAULTS.disciplineCurve.ariaLabel,
  window: windowMode = "4H",
  gridLines = true,
  className = "",
}: {
  milestones?: readonly Milestone[];
  eyebrow?: string;
  ariaLabel?: string;
  window?: "1H" | "4H" | "1D";
  gridLines?: boolean;
  className?: string;
}) {
  const list = milestones.length >= 3 ? milestones : NEUTRAL_WIDGET_DEFAULTS.disciplineCurve.milestones;
  const [scrubIdx, setScrubIdx] = useState<number>(list.length - 1);
  const w = 360;
  const h = 130;
  const pad = 16;

  const pts = list.map((m, i) => ({
    x: pad + (i / (list.length - 1)) * (w - pad * 2),
    y: h - pad - (m.clarity / 100) * (h - pad * 2),
  }));

  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  const area = `${d} L${pts[pts.length - 1].x.toFixed(1)} ${h} L${pts[0].x.toFixed(1)} ${h} Z`;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setScrubIdx(Math.round(ratio * (list.length - 1)));
  };

  const active = list[scrubIdx] ?? list[list.length - 1];
  const activePt = pts[scrubIdx] ?? pts[pts.length - 1];

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 shadow-[var(--shadow)] sm:p-6 ${className}`.trim()}
    >
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span
            className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {eyebrow} · {active.clarity}%
          </span>
          <h3 className="rt-h mt-1 text-lg font-semibold tracking-tight text-ink sm:text-xl">{active.label}</h3>
        </div>
        <span
          className="pro-mono rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {active.step} · {windowMode}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        onPointerMove={onMove}
        className="mt-4 h-32 w-full cursor-crosshair touch-pan-y"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id="pro-curve-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLines
          ? [0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={ratio}
                x1={pad}
                y1={pad + ratio * (h - pad * 2)}
                x2={w - pad}
                y2={pad + ratio * (h - pad * 2)}
                stroke="var(--hairline)"
                strokeWidth="1"
              />
            ))
          : null}

        <path d={area} fill="url(#pro-curve-fill)" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />

        <line
          x1={activePt.x}
          y1={pad}
          x2={activePt.x}
          y2={h - pad}
          stroke="var(--hairline-strong)"
          strokeDasharray="3 3"
        />
        <circle cx={activePt.x} cy={activePt.y} r="10" fill="var(--accent)" fillOpacity="0.16" />
        <circle cx={activePt.x} cy={activePt.y} r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
      </svg>

      <div className="mt-2 grid grid-cols-5 gap-1 border-t border-hairline pt-2.5">
        {list.map((m, i) => (
          <button
            key={m.step}
            type="button"
            onClick={() => setScrubIdx(i)}
            className={`min-h-[32px] rounded px-1.5 text-[11px] font-semibold transition ${
              i === scrubIdx ? "bg-accent/12 text-ink" : "text-mute hover:text-ink"
            }`}
          >
            {m.step}
          </button>
        ))}
      </div>
    </div>
  );
}
