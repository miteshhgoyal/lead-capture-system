"use client";

import { useState } from "react";

/**
 * Accessible Before/After study methodology split slider powered by native range control
 * so both pointer scrubbing and keyboard arrow keys work at full WCAG contrast.
 */
export function BeforeAfterFrameworkReveal({
  beforeTitle = "Scattered Trial & Error",
  beforePoints = [
    "Random clips with conflicting rules",
    "No clear checklist before acting",
    "Guesswork review after results",
  ],
  afterTitle = "This Live Class System",
  afterPoints = [
    "Clear 4-module linear walkthrough",
    "Repeatable pre-session risk checklist",
    "Live open Q&A with real case notes",
  ],
  className = "",
}: {
  beforeTitle?: string;
  beforePoints?: readonly string[];
  afterTitle?: string;
  afterPoints?: readonly string[];
  className?: string;
}) {
  const [split, setSplit] = useState(52);

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-xs ${className}`.trim()}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="pro-mono font-bold uppercase tracking-wider text-mute">Framework Comparison</span>
        <span className="pro-mono font-semibold" style={{ color: "var(--accent-text, var(--accent))" }}>
          {split}% / {100 - split}%
        </span>
      </div>

      <div className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className="rounded-xl border border-hairline bg-bg-alt p-4 transition-opacity"
          style={{ opacity: split >= 20 ? 1 : 0.6 }}
        >
          <div className="text-xs font-bold uppercase tracking-wider text-mute">Before</div>
          <h4 className="rt-h mt-1 text-base font-bold text-ink">{beforeTitle}</h4>
          <ul className="mt-3 space-y-2 text-xs text-mute">
            {beforePoints.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span aria-hidden="true">×</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="rounded-xl border border-accent/40 bg-accent/5 p-4 transition-opacity"
          style={{ opacity: 100 - split >= 15 ? 1 : 0.7 }}
        >
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
            After Class
          </div>
          <h4 className="rt-h mt-1 text-base font-bold text-ink">{afterTitle}</h4>
          <ul className="mt-3 space-y-2 text-xs text-ink">
            {afterPoints.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span aria-hidden="true" style={{ color: "var(--accent-text, var(--accent))" }}>✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4">
        <label className="flex items-center justify-between text-[11px] font-medium text-mute">
          <span>Scattered</span>
          <span>Live Framework Focus</span>
        </label>
        <input
          type="range"
          min={15}
          max={85}
          value={split}
          aria-label="Compare before guesswork and live framework focus"
          onChange={(e) => setSplit(Number(e.target.value))}
          className="mt-1.5 h-2 w-full cursor-pointer accent-[var(--accent)]"
        />
      </div>
    </div>
  );
}
