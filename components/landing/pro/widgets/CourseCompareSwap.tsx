"use client";

import { useState } from "react";
import { ArrowDownUp, Check, X } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

/**
 * Adapted from AssetSwap: two-slab comparison swap with cumulative 180-degree arrow flip.
 * Fully data-driven across archetypes.
 */
export function CourseCompareSwap({
  freeLabel = NEUTRAL_WIDGET_DEFAULTS.courseCompare.leftTitle,
  paidLabel = NEUTRAL_WIDGET_DEFAULTS.courseCompare.rightTitle,
  leftBadge = NEUTRAL_WIDGET_DEFAULTS.courseCompare.leftBadge,
  leftCost = NEUTRAL_WIDGET_DEFAULTS.courseCompare.leftCost,
  leftPoints = NEUTRAL_WIDGET_DEFAULTS.courseCompare.leftPoints,
  rightBadge = NEUTRAL_WIDGET_DEFAULTS.courseCompare.rightBadge,
  rightCost = NEUTRAL_WIDGET_DEFAULTS.courseCompare.rightCost,
  rightPoints = NEUTRAL_WIDGET_DEFAULTS.courseCompare.rightPoints,
  layout = "stacked",
  highlightStyle = "accent-border",
  className = "",
}: {
  freeLabel?: string;
  paidLabel?: string;
  leftBadge?: string;
  leftCost?: string;
  leftPoints?: readonly string[];
  rightBadge?: string;
  rightCost?: string;
  rightPoints?: readonly string[];
  layout?: "stacked" | "side-by-side";
  highlightStyle?: "accent-border" | "solid-contrast";
  className?: string;
}) {
  const [turns, setTurns] = useState(0);
  const flipped = turns % 2 === 1;

  const cards = [
    { id: "primary", badge: leftBadge, title: freeLabel, cost: leftCost, positive: true, points: leftPoints },
    { id: "secondary", badge: rightBadge, title: paidLabel, cost: rightCost, positive: false, points: rightPoints },
  ];

  const ordered = flipped ? [cards[1], cards[0]] : cards;

  return (
    <div
      className={`relative mx-auto ${
        layout === "side-by-side" ? "grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2" : "max-w-md space-y-2"
      } ${className}`.trim()}
    >
      {ordered.map((card, i) => {
        const solidPos = card.positive && highlightStyle === "solid-contrast";
        return (
          <div key={card.id} className="relative">
            <div
              className={`rounded-[var(--radius-2xl,1rem)] border p-5 transition-colors ${
                card.positive
                  ? solidPos
                    ? "border-ink bg-ink text-bg shadow-md"
                    : "border-accent bg-card shadow-md"
                  : "border-hairline bg-bg-alt/70 text-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
                  style={{
                    color: card.positive
                      ? solidPos
                        ? "var(--bg)"
                        : "var(--accent-text, var(--accent))"
                      : "var(--mute)",
                  }}
                >
                  {card.badge}
                </span>
                <span className={`text-xs font-semibold ${solidPos ? "text-bg" : "text-ink"}`}>{card.cost}</span>
              </div>
              <h3 className={`rt-h mt-1.5 text-lg font-semibold ${solidPos ? "text-bg" : "text-ink"}`}>{card.title}</h3>
              <ul className="mt-3 space-y-1.5">
                {card.points.map((pt) => (
                  <li
                    key={pt}
                    className={`flex items-center gap-2 text-xs sm:text-sm ${
                      solidPos ? "text-bg/90" : card.positive ? "text-ink" : "text-mute"
                    }`}
                  >
                    {card.positive ? (
                      <Check className={`size-3.5 shrink-0 ${solidPos ? "text-bg" : "text-up"}`} aria-hidden="true" />
                    ) : (
                      <X className="size-3.5 shrink-0 text-down" aria-hidden="true" />
                    )}
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {layout === "stacked" && i === 0 && (
              <div className="relative z-10 -my-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => setTurns((t) => t + 1)}
                  aria-label="Swap comparison order"
                  className="inline-flex size-11 items-center justify-center rounded-full border border-hairline-strong bg-card text-ink shadow-md transition-transform duration-300 hover:border-accent"
                  style={{ transform: `rotate(${turns * 180}deg)` }}
                >
                  <ArrowDownUp className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
