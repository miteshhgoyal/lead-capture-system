"use client";

import { usePrefersReducedMotion } from "../../motion/hooks";

const DEFAULT_TOOLS = [
  "Market Structure",
  "Fixed Risk Sizing",
  "Invalidation Levels",
  "Session Journaling",
  "Checklist Templates",
  "Live Case Reviews",
  "Open Q&A",
] as const;

/**
 * Pure CSS marquee strip inspired by CurvedLoop + TextLoop (samples.txt):
 * pauses cleanly on hover/focus-within and flattens to a static flex-wrap strip under reduced motion.
 */
export function WorkflowToolsMarquee({
  items = DEFAULT_TOOLS,
  className = "",
}: {
  items?: readonly string[];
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

  return (
    <div className={`group relative overflow-hidden py-2 ${className}`.trim()}>
      <div className="flex w-max gap-3 [animation:rt-marquee_28s_linear_infinite] group-hover:[animation-play-state:paused]">
        {[...items, ...items].map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            aria-hidden={idx >= items.length}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-hairline bg-card px-3.5 py-1.5 text-xs font-semibold text-ink shadow-2xs"
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
