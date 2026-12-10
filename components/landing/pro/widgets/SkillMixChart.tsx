"use client";

import { useState } from "react";
import { RollingDigits } from "../primitives/RollingDigits";

interface MixSegment {
  label: string;
  mins: number;
}

interface MixColumn {
  id: string;
  title: string;
  segments: MixSegment[];
}

const TRACKS: Record<"Core" | "Deep-Dive", MixColumn[]> = {
  Core: [
    { id: "s1", title: "Part 1", segments: [{ label: "Concepts", mins: 15 }, { label: "Charts", mins: 10 }, { label: "Risk", mins: 5 }] },
    { id: "s2", title: "Part 2", segments: [{ label: "Concepts", mins: 10 }, { label: "Charts", mins: 18 }, { label: "Risk", mins: 7 }] },
    { id: "s3", title: "Part 3", segments: [{ label: "Concepts", mins: 8 }, { label: "Charts", mins: 12 }, { label: "Risk", mins: 15 }] },
    { id: "s4", title: "Q&A", segments: [{ label: "Concepts", mins: 5 }, { label: "Charts", mins: 15 }, { label: "Risk", mins: 10 }] },
  ],
  "Deep-Dive": [
    { id: "s1", title: "Part 1", segments: [{ label: "Concepts", mins: 12 }, { label: "Charts", mins: 16 }, { label: "Risk", mins: 7 }] },
    { id: "s2", title: "Part 2", segments: [{ label: "Concepts", mins: 8 }, { label: "Charts", mins: 22 }, { label: "Risk", mins: 12 }] },
    { id: "s3", title: "Part 3", segments: [{ label: "Concepts", mins: 6 }, { label: "Charts", mins: 15 }, { label: "Risk", mins: 19 }] },
    { id: "s4", title: "Q&A", segments: [{ label: "Concepts", mins: 5 }, { label: "Charts", mins: 20 }, { label: "Risk", mins: 15 }] },
  ],
};

/**
 * Adapted from StackedBars: interactive curriculum session time breakdown (minutes per topic).
 * Zero framer-motion, zero fake visitor counts, full keyboard & mobile support.
 */
export function SkillMixChart({ className = "" }: { className?: string }) {
  const [mode, setMode] = useState<"Core" | "Deep-Dive">("Core");
  const [active, setActive] = useState<number | null>(null);

  const cols = TRACKS[mode];
  const totalMins = cols.reduce((acc, c) => acc + c.segments.reduce((s, x) => s + x.mins, 0), 0);
  const maxCol = Math.max(...cols.map((c) => c.segments.reduce((s, x) => s + x.mins, 0)));
  const current = active !== null ? cols[active] : null;
  const shownMins = current ? current.segments.reduce((s, x) => s + x.mins, 0) : totalMins;

  const segColors = ["var(--accent)", "var(--accent-2, var(--accent))", "color-mix(in oklab, var(--accent) 45%, var(--ink))"];

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}
      onMouseLeave={() => setActive(null)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="pro-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            SESSION PACING
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <RollingDigits value={`${shownMins}`} className="text-2xl font-extrabold text-ink sm:text-3xl" />
            <span className="text-xs font-medium text-mute">
              min {current ? `in ${current.title}` : "total workshop"}
            </span>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-hairline bg-bg-alt p-1" role="tablist" aria-label="Pacing view">
          {(["Core", "Deep-Dive"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition ${
                mode === m ? "bg-card text-ink shadow-sm" : "text-mute hover:text-ink"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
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
              aria-label={`${col.title}: ${col.segments.map((s) => `${s.label} ${s.mins} min`).join(", ")}`}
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
                {s.label}: {s.mins}m
              </span>
            ))}
          </div>
        ) : (
          <span>Select a segment to inspect concept, chart, and risk time split.</span>
        )}
      </div>
    </div>
  );
}
