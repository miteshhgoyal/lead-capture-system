"use client";

import { useEffect, useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";

/**
 * Adapted from RotatingText: cycles short outcome phrases inside real DOM heading text
 * using lightweight CSS transitions (zero motion/react dependency).
 */
export function RotatingOutcomeWord({
  prefix,
  phrases = NEUTRAL_WIDGET_DEFAULTS.rotatingFallbacks,
  intervalMs = 2600,
  effect = "slide",
  highlight = "pill",
  staggerFrom = "first",
  className = "",
}: {
  prefix: string;
  phrases?: readonly string[];
  intervalMs?: number;
  effect?: "slide" | "flip" | "blur" | "scale" | "drop";
  highlight?: "pill" | "underline" | "bracket" | "none";
  staggerFrom?: "first" | "center" | "last";
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const list = phrases.length > 0 ? phrases : NEUTRAL_WIDGET_DEFAULTS.rotatingFallbacks;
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
  const highlightStyle =
    highlight === "pill"
      ? { backgroundColor: "var(--accent)", color: "var(--accent-ink)" }
      : highlight === "underline"
        ? { borderBottom: "3px solid var(--accent)", color: "var(--accent-text, var(--accent))" }
        : highlight === "bracket"
          ? { border: "1px solid var(--hairline-strong)", color: "var(--accent-text, var(--accent))" }
          : { color: "var(--accent-text, var(--accent))" };

  return (
    <h1
      className={`rt-h pro-hero-display font-extrabold text-ink ${className}`.trim()}
      data-stagger={staggerFrom}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span>{prefix} </span>
      <span className="sr-only">{list[0]}</span>
      <span
        aria-hidden="true"
        className={`mt-1 inline-flex items-center overflow-hidden align-baseline ${
          highlight === "pill" || highlight === "bracket"
            ? "rounded-[var(--radius-xl,0.75rem)] px-3 py-0.5"
            : "pb-0.5"
        }`}
        style={highlightStyle}
      >
        <span key={active} data-effect={effect} className="pro-rot-word inline-block">
          {highlight === "bracket" ? `[ ${active} ]` : active}
        </span>
      </span>
    </h1>
  );
}
