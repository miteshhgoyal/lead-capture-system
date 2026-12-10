"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";

export interface ElasticTopicStage {
  id: string;
  label: string;
  focus: string;
  takeaways: readonly string[];
}

const DEFAULT_STAGES: readonly ElasticTopicStage[] = [
  {
    id: "foundations",
    label: "1. Foundations",
    focus: "Clear rules before taking any live action.",
    takeaways: ["Spot key structural zones cleanly", "Cut distracting indicators from your workspace", "Build a repeatable 3-step scan"],
  },
  {
    id: "applied",
    label: "2. Applied Cases",
    focus: "Step-by-step historical examples walked live.",
    takeaways: ["Walk real examples without hindsight bias", "Define invalidation levels upfront", "Size decisions calmly inside your limit"],
  },
  {
    id: "qa",
    label: "3. Live Q&A",
    focus: "Direct questions answered on air with the mentor.",
    takeaways: ["Review attendee examples together", "Clarify common beginner bottlenecks", "Leave with your printable checklist"],
  },
];

/**
 * Adapted from Elastic blocks (samples.txt): springy sliding pill bar that stretches
 * gently on transition and lets visitors inspect each live class depth tier.
 */
export function ElasticTopicPills({
  stages = DEFAULT_STAGES,
  className = "",
}: {
  stages?: readonly ElasticTopicStage[];
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const current = stages[idx] ?? stages[0];

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-xs ${className}`.trim()}>
      <div
        role="tablist"
        aria-label="Session progression stages"
        className="relative grid grid-cols-3 gap-1 rounded-xl border border-hairline bg-bg-alt p-1"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-lg bg-accent shadow-xs"
          style={{
            width: `calc((100% - 0.5rem) / ${stages.length})`,
            transform: `translateX(${idx * 100}%)`,
            transition: reduced ? undefined : "transform 340ms cubic-bezier(0.34, 1.38, 0.64, 1)",
          }}
        />
        {stages.map((st, i) => {
          const active = i === idx;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setIdx(i)}
              className={`relative z-10 min-h-[44px] rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                active ? "text-accent-ink" : "text-mute hover:text-ink"
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-2.5">
        <p className="text-sm font-semibold text-ink">{current.focus}</p>
        <ul className="space-y-1.5 text-xs text-mute">
          {current.takeaways.map((pt) => (
            <li key={pt} className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
