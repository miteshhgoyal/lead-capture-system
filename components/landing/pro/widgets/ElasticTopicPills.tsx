"use client";

import { useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";

export interface ElasticTopicStage {
  id: string;
  label: string;
  focus: string;
  takeaways: readonly string[];
}

/**
 * Adapted from Elastic blocks: springy sliding/underline bar across stages.
 */
export function ElasticTopicPills({
  stages = NEUTRAL_WIDGET_DEFAULTS.elasticStages,
  pillShape = "rounded",
  indicator = "slide",
  className = "",
}: {
  stages?: readonly ElasticTopicStage[];
  pillShape?: "rounded" | "sharp";
  indicator?: "slide" | "underline";
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const current = stages[idx] ?? stages[0];
  const radiusCls = pillShape === "sharp" ? "rounded-sm" : "rounded-lg";

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-2xs ${className}`.trim()}>
      <div
        role="tablist"
        aria-label="Process stages"
        className={`relative grid grid-cols-3 gap-1 border border-hairline bg-bg-alt p-1 ${
          pillShape === "sharp" ? "rounded-md" : "rounded-xl"
        }`}
      >
        {indicator === "slide" ? (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 bottom-1 left-1 bg-accent shadow-2xs ${radiusCls}`}
            style={{
              width: `calc((100% - 0.5rem) / ${stages.length})`,
              transform: `translateX(${idx * 100}%)`,
              transition: reduced ? undefined : "transform 340ms cubic-bezier(0.34, 1.38, 0.64, 1)",
            }}
          />
        ) : null}
        {stages.map((st, i) => {
          const active = i === idx;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setIdx(i)}
              className={`relative z-10 min-h-[44px] px-2 py-2 text-xs font-semibold transition-colors ${radiusCls} ${
                active
                  ? indicator === "underline"
                    ? "border-b-2 border-accent text-ink"
                    : "text-accent-ink"
                  : "text-mute hover:text-ink"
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
