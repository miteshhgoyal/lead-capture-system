"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";

const DEFAULT_PHRASES = [
  "With Structure",
  "With Clear Risk Rules",
  "Without Guesswork",
];

/**
 * Adapted from RotatingText: cycles short outcome phrases inside real DOM heading text
 * using lightweight CSS clip/slide transitions (zero motion/react dependency).
 */
export function RotatingOutcomeWord({
  prefix,
  phrases = DEFAULT_PHRASES,
  intervalMs = 2600,
  className = "",
}: {
  prefix: string;
  phrases?: readonly string[];
  intervalMs?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const list = phrases.length > 0 ? phrases : DEFAULT_PHRASES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused || list.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % list.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [reduced, paused, list.length, intervalMs]);

  const active = list[index % list.length];

  return (
    <h1
      className={`rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08] ${className}`.trim()}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span>{prefix} </span>
      <span className="sr-only">{list[0]}</span>
      <span
        aria-hidden="true"
        className="mt-1 inline-flex items-center overflow-hidden rounded-[var(--radius-xl,0.75rem)] px-3 py-0.5 align-baseline"
        style={{ backgroundColor: "var(--accent)", color: "var(--accent-ink)" }}
      >
        <span key={active} className="pro-rot-word inline-block">
          {active}
        </span>
      </span>
    </h1>
  );
}
