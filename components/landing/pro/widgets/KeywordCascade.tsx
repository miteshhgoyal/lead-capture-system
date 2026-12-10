"use client";

import { useRef } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useInView } from "../hooks/useInView";

const DEFAULT_KEYWORDS = [
  "Market Structure",
  "Position Sizing",
  "Liquidity Sweeps",
  "Stop Placement",
  "Session Review",
  "Live Q&A",
  "Risk-to-Reward",
  "Discipline",
];

/**
 * Adapted from FallingText: below-the-fold staggered CSS spring drop triggered by IntersectionObserver
 * (zero matter-js dependency; static pills for reduced motion).
 */
export function KeywordCascade({
  words = DEFAULT_KEYWORDS,
  className = "",
}: {
  words?: readonly string[];
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const inView = useInView(hostRef, { once: true, threshold: 0.25 });
  const reduced = usePrefersReducedMotion();
  const shown = reduced || inView;

  return (
    <div
      ref={hostRef}
      className={`flex flex-wrap items-center justify-center gap-2.5 rounded-[var(--radius-2xl,1rem)] border border-hairline bg-bg-alt/60 p-5 ${className}`.trim()}
    >
      {words.map((word, idx) => {
        const tilt = ((idx % 5) - 2) * 1.4;
        return (
          <span
            key={word}
            style={{
              transitionDelay: reduced ? "0ms" : `${idx * 55}ms`,
              transform: shown ? `translateY(0) rotate(${tilt}deg)` : "translateY(-22px) scale(0.92)",
              opacity: shown ? 1 : 0,
            }}
            className={`inline-block rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-all duration-500 ease-out ${
              idx % 3 === 0 ? "border-accent/40 bg-accent/10 text-ink" : "border-hairline bg-card text-mute"
            }`}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}
