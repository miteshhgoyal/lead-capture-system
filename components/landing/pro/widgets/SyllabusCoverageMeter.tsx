"use client";

import { useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { RollingDigits } from "../primitives/RollingDigits";

export interface SyllabusSlice {
  id: string;
  name: string;
  percent: number;
  summary: string;
}

/**
 * Adapted from ContextMeter: dual Bar / Dot-Field composition meter with
 * RollingDigits and interactive chip focus. Zero external animation libs.
 */
export function SyllabusCoverageMeter({
  slices = NEUTRAL_WIDGET_DEFAULTS.syllabusMeter.slices,
  eyebrow = NEUTRAL_WIDGET_DEFAULTS.syllabusMeter.eyebrow,
  summaryLabel = NEUTRAL_WIDGET_DEFAULTS.syllabusMeter.summaryLabel,
  view: initialView = "bar",
  colour = "Accent",
  className = "",
}: {
  slices?: readonly SyllabusSlice[];
  eyebrow?: string;
  summaryLabel?: string;
  view?: "bar" | "dots";
  colour?: "Accent" | "Mono";
  className?: string;
}) {
  const list = slices.length >= 2 ? slices : NEUTRAL_WIDGET_DEFAULTS.syllabusMeter.slices;
  const [view, setView] = useState<"bar" | "dots">(initialView);
  const [hot, setHot] = useState<string | null>(null);

  const total = list.reduce((sum, s) => sum + s.percent, 0);
  const activeSlice = list.find((s) => s.id === hot) ?? null;
  const shownPct = activeSlice ? activeSlice.percent : total;

  const dots: { sliceId: string; toneIdx: number }[] = [];
  list.forEach((s, idx) => {
    const count = Math.max(1, Math.round((s.percent / Math.max(1, total)) * 50));
    for (let i = 0; i < count && dots.length < 50; i++) {
      dots.push({ sliceId: s.id, toneIdx: idx });
    }
  });
  while (dots.length < 50) dots.push({ sliceId: list[list.length - 1].id, toneIdx: list.length - 1 });

  const toneBg = (idx: number) => {
    if (colour === "Mono") {
      if (idx === 0) return "var(--ink)";
      if (idx === 1) return "color-mix(in oklab, var(--ink) 70%, transparent)";
      if (idx === 2) return "color-mix(in oklab, var(--ink) 45%, transparent)";
      return "color-mix(in oklab, var(--ink) 25%, transparent)";
    }
    if (idx === 0) return "var(--accent)";
    if (idx === 1) return "var(--accent-2, var(--accent))";
    if (idx === 2) return "color-mix(in oklab, var(--accent) 62%, var(--ink))";
    return "color-mix(in oklab, var(--accent) 42%, var(--mute))";
  };

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}
      onMouseLeave={() => setHot(null)}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <span
            className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {eyebrow}
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <RollingDigits value={`${shownPct}%`} className="text-2xl font-semibold text-ink sm:text-3xl" />
            <span className="text-xs font-medium text-mute">
              {activeSlice ? activeSlice.name : summaryLabel}
            </span>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-hairline bg-bg-alt p-1" role="tablist" aria-label="Meter view">
          {(["bar", "dots"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={view === m}
              onClick={() => setView(m)}
              className={`min-h-[36px] rounded-full px-3 text-xs font-semibold capitalize transition ${
                view === m ? "bg-card text-ink shadow-xs" : "text-mute hover:text-ink"
              }`}
            >
              {m === "bar" ? "Bar" : "Dots"}
            </button>
          ))}
        </div>
      </div>

      {view === "bar" ? (
        <div className="mt-5 flex h-4 w-full gap-1 overflow-hidden rounded-lg bg-bg-alt p-0.5" aria-hidden="true">
          {list.map((s, idx) => (
            <div
              key={s.id}
              onMouseEnter={() => setHot(s.id)}
              style={{
                flexGrow: s.percent,
                backgroundColor: toneBg(idx),
                opacity: hot && hot !== s.id ? 0.3 : 1,
              }}
              className="h-full rounded-[4px] transition-all duration-300"
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-10 gap-1.5" aria-hidden="true">
          {dots.map((d, i) => (
            <span
              key={i}
              onMouseEnter={() => setHot(d.sliceId)}
              style={{
                backgroundColor: toneBg(d.toneIdx),
                opacity: hot && hot !== d.sliceId ? 0.25 : 1,
              }}
              className="h-3 w-full rounded-[3px] transition-opacity duration-200"
            />
          ))}
        </div>
      )}

      <p className="mt-3 min-h-[18px] text-xs text-mute">
        {activeSlice ? activeSlice.summary : "Hover or tap a segment below to inspect its focus."}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {list.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onMouseEnter={() => setHot(s.id)}
            onFocus={() => setHot(s.id)}
            onClick={() => setHot((cur) => (cur === s.id ? null : s.id))}
            className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
              hot === s.id ? "border-accent bg-accent/10 text-ink" : "border-hairline bg-bg text-mute hover:text-ink"
            }`}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: toneBg(idx) }} aria-hidden="true" />
            <span>{s.name}</span>
            <span className="tabular-nums text-[11px] font-semibold">{s.percent}%</span>
          </button>
        ))}
      </div>
    </div>
  );
}
