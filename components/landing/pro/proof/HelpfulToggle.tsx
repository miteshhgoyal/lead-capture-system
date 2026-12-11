"use client";

import { useState } from "react";
import { ThumbsUp } from "lucide-react";

/**
 * Adapted from Like: accessible toggle button with pure CSS bloom / firework micro-burst.
 * Zero invented counts — confirms only the visitor's own toggle state.
 */
export function HelpfulToggle({
  label = "Helpful",
  activeLabel = "Marked helpful",
  effect = "Bloom",
  color = "accent",
  className = "",
}: {
  label?: string;
  activeLabel?: string;
  effect?: "Bloom" | "Firework";
  color?: "accent" | "ink";
  className?: string;
}) {
  const [helpful, setHelpful] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={helpful}
      onClick={() => setHelpful((v) => !v)}
      className={`group relative inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
        helpful
          ? color === "ink"
            ? "border-ink bg-ink text-bg"
            : "border-accent bg-accent/10 text-ink"
          : "border-hairline bg-card text-mute hover:border-hairline-strong hover:text-ink"
      } ${className}`.trim()}
    >
      <span className="relative flex size-4 items-center justify-center">
        {helpful ? (
          <span
            aria-hidden="true"
            className="pro-helpful-ring"
            style={{
              borderStyle: effect === "Firework" ? "dashed" : "solid",
              borderColor: color === "ink" ? "var(--ink)" : "var(--accent)",
            }}
          />
        ) : null}
        <ThumbsUp
          className={`size-3.5 transition-transform ${
            helpful ? `scale-110 ${color === "ink" ? "text-bg" : "text-accent"}` : ""
          }`}
          aria-hidden="true"
        />
      </span>
      <span>{helpful ? activeLabel : label}</span>
    </button>
  );
}
