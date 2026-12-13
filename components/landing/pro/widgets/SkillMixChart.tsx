"use client";

import { useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { RollingDigits } from "../primitives/RollingDigits";

export interface MixSegment {
  label: string;
  mins: number;
}

export interface MixColumn {
  id: string;
  title: string;
  segments: MixSegment[];
}

/**
 * Adapted from StackedBars: interactive multi-column breakdown driven cleanly via props.
 * Zero framer-motion, zero fake visitor counts, full keyboard & mobile support.
 */
export function SkillMixChart({
  eyebrow = NEUTRAL_WIDGET_DEFAULTS.skillMix.eyebrow,
  unitLabel = NEUTRAL_WIDGET_DEFAULTS.skillMix.unitLabel,
  tabs = NEUTRAL_WIDGET_DEFAULTS.skillMix.tabs,
  columns = NEUTRAL_WIDGET_DEFAULTS.skillMix.columns,
  colour = "Accent",
  periodToggle = true,
  className = "",
}: {
  eyebrow?: string;
  unitLabel?: string;
  tabs?: readonly [string, string];
  columns?: Record<string, MixColumn[]>;
  colour?: "Accent" | "Mono";
  periodToggle?: boolean;
  className?: string;
}) {
  const [mode, setMode] = useState<string>(tabs[0]);
  const [active, setActive] = useState<number | null>(null);

  const cols = columns[mode] ?? Object.values(columns)[0] ?? [];
  const totalVal = cols.reduce((acc, c) => acc + c.segments.reduce((s, x) => s + x.mins, 0), 0);
  const maxCol = Math.max(1, ...cols.map((c) => c.segments.reduce((s, x) => s + x.mins, 0)));
  const current = active !== null ? cols[active] : null;
  const shownVal = current ? current.segments.reduce((s, x) => s + x.mins, 0) : totalVal;

  const segColors =
    colour === "Mono"
      ? ["var(--ink)", "color-mix(in oklab, var(--ink) 62%, transparent)", "color-mix(in oklab, var(--ink) 30%, transparent)"]
      : ["var(--accent)", "var(--accent-2, var(--accent))", "color-mix(in oklab, var(--accent) 45%, var(--ink))"];

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}
      onMouseLeave={() => setActive(null)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span
            className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {eyebrow}
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <RollingDigits value={`${shownVal}`} className="text-2xl font-semibold text-ink sm:text-3xl" />
            <span className="text-xs font-medium text-mute">
              {unitLabel} {current ? `in ${current.title}` : "total"}
            </span>
          </div>
        </div>

        {periodToggle ? (
          <div className="inline-flex rounded-full border border-hairline bg-bg-alt p-1" role="tablist" aria-label="View profile">
            {tabs.map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition ${
                  mode === m ? "bg-card text-ink shadow-xs" : "text-mute hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-4 items-end gap-3 sm:gap-4" style={{ height: 140 }}>
        {cols.map((col, idx) => {
          const isOn = active === idx;
          const dim = active !== null && !isOn;
          return (
            <button
              key={col.id}
              type="button"
              onMouseEnter={() => setActive(idx)}
              onFocus={() => setActive(idx)}
              onClick={() => setActive((cur) => (cur === idx ? null : idx))}
              aria-label={`${col.title}: ${col.segments.map((s) => `${s.label} ${s.mins}`).join(", ")}`}
              className={`group flex h-full flex-col justify-end rounded-xl p-1.5 text-center transition ${
                isOn ? "ring-2 ring-accent bg-bg-alt/70" : "hover:bg-bg-alt/40"
              }`}
              style={{ opacity: dim ? 0.45 : 1 }}
            >
              <div className="flex w-full flex-col-reverse gap-1">
                {col.segments.map((seg, si) => (
                  <span
                    key={seg.label}
                    className="block w-full rounded-[4px] transition-all duration-300"
                    style={{
                      height: `${Math.max(10, Math.round((seg.mins / maxCol) * 96))}px`,
                      backgroundColor: segColors[si % segColors.length],
                    }}
                  />
                ))}
              </div>
              <span className="mt-2 text-[11px] font-semibold text-ink">{col.title}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs text-mute">
        {current ? (
          <div className="flex flex-wrap gap-3">
            {current.segments.map((s, si) => (
              <span key={s.label} className="inline-flex items-center gap-1.5 font-medium text-ink">
                <span className="size-2 rounded-full" style={{ backgroundColor: segColors[si % segColors.length] }} aria-hidden="true" />
                {s.label}: {s.mins}
              </span>
            ))}
          </div>
        ) : (
          <span>Select a column to inspect its detailed breakdown.</span>
        )}
      </div>
    </div>
  );
}
