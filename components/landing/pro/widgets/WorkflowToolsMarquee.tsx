"use client";

import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";

/**
 * Pure CSS marquee strip supporting `direction`, `outline`, and `speed` variants.
 */
export function WorkflowToolsMarquee({
  items = NEUTRAL_WIDGET_DEFAULTS.marqueeItems,
  direction = "left",
  outline = false,
  speed = "normal",
  className = "",
}: {
  items?: readonly string[];
  direction?: "left" | "right";
  outline?: boolean;
  speed?: "normal" | "slow";
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return (
      <div className={`flex flex-wrap gap-2 py-2 ${className}`.trim()}>
        {items.map((item) => (
          <span
            key={item}
            className="rounded-full border border-hairline bg-card px-3 py-1 text-xs font-medium text-ink"
          >
            {item}
          </span>
        ))}
      </div>
    );
  }

  const dur = speed === "slow" ? "40s" : "28s";
  const dir = direction === "right" ? "reverse" : "normal";

  return (
    <div className={`group relative overflow-hidden py-2 ${className}`.trim()}>
      <div
        className="flex w-max gap-3 group-hover:[animation-play-state:paused]"
        style={{
          animation: `rt-marquee ${dur} linear infinite`,
          animationDirection: dir,
        }}
      >
        {[...items, ...items].map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            aria-hidden={idx >= items.length}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              outline
                ? "border-hairline-strong bg-transparent text-ink"
                : "border-hairline bg-card text-ink shadow-2xs"
            }`}
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
