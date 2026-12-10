"use client";

import { useState, type PointerEvent } from "react";

interface Milestone {
  step: string;
  label: string;
  clarity: number;
}

const MILESTONES: Milestone[] = [
  { step: "Start", label: "Guessing entries", clarity: 18 },
  { step: "Min 15", label: "Price structure", clarity: 36 },
  { step: "Min 35", label: "Risk sizing rule", clarity: 58 },
  { step: "Min 55", label: "Live chart plan", clarity: 78 },
  { step: "Q&A", label: "Repeatable routine", clarity: 94 },
];

/**
 * Adapted from Balance: Catmull-Rom smooth SVG progression curve with interactive scrub
 * across live session milestones. Zero fake P&L or financial return promises.
 */
export function DisciplineCurveCard({ className = "" }: { className?: string }) {
  const [scrubIdx, setScrubIdx] = useState<number>(MILESTONES.length - 1);
  const w = 320;
  const h = 110;
  const pad = 12;

  const pts = MILESTONES.map((m, i) => ({
    x: pad + (i / (MILESTONES.length - 1)) * (w - pad * 2),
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
    setScrubIdx(Math.round(ratio * (MILESTONES.length - 1)));
  };

  const active = MILESTONES[scrubIdx];
  const activePt = pts[scrubIdx];

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}>
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span className="pro-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            SESSION ARC
          </span>
          <h3 className="rt-h mt-0.5 text-lg font-bold text-ink">{active.label}</h3>
        </div>
        <span className="pro-mono rounded-full bg-accent/10 px-2.5 py-1 text-xs font-bold" style={{ color: "var(--accent-text, var(--accent))" }}>
          {active.step}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        onPointerMove={onMove}
        className="mt-4 h-28 w-full cursor-crosshair touch-pan-y"
        role="img"
        aria-label="Workshop progression from guesswork to a repeatable routine"
      >
        <path d={area} fill="var(--accent)" fillOpacity="0.12" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={activePt.x} y1={pad} x2={activePt.x} y2={h - pad} stroke="var(--hairline-strong)" strokeDasharray="3 3" />
        <circle cx={activePt.x} cy={activePt.y} r="5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
      </svg>

      <div className="mt-2 flex justify-between gap-1">
        {MILESTONES.map((m, i) => (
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
