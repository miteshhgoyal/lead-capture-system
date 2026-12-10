"use client";

import { useState } from "react";
import { ArrowDownUp, Check, X } from "lucide-react";

/**
 * Adapted from AssetSwap: two-slab comparison swap with cumulative 180-degree arrow flip
 * contrasting unguided self-study against the structured free live session.
 */
export function CourseCompareSwap({
  freeLabel = "This Free Live Class",
  paidLabel = "Random Self-Study",
  className = "",
}: {
  freeLabel?: string;
  paidLabel?: string;
  className?: string;
}) {
  const [turns, setTurns] = useState(0);
  const flipped = turns % 2 === 1;

  const cards = [
    {
      id: "free",
      badge: "RECOMMENDED",
      title: freeLabel,
      cost: "₹0 · Live",
      positive: true,
      points: ["Structured price action framework", "Clear risk sizing rules", "Live mentor Q&A on real charts"],
    },
    {
      id: "self",
      badge: "COMMON TRAP",
      title: paidLabel,
      cost: "Trial & Error",
      positive: false,
      points: ["Conflicting indicator videos", "No clear stop-loss sizing", "No live feedback on mistakes"],
    },
  ];

  const ordered = flipped ? [cards[1], cards[0]] : cards;

  return (
    <div className={`relative mx-auto max-w-md space-y-2 ${className}`.trim()}>
      {ordered.map((card, i) => (
        <div key={card.id} className="relative">
          <div
            className={`rounded-[var(--radius-2xl,1rem)] border p-5 transition-colors ${
              card.positive ? "border-accent bg-card shadow-md" : "border-hairline bg-bg-alt/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="pro-mono text-[10px] font-bold uppercase tracking-widest"
                style={{ color: card.positive ? "var(--accent-text, var(--accent))" : "var(--mute)" }}
              >
                {card.badge}
              </span>
              <span className="text-xs font-bold text-ink">{card.cost}</span>
            </div>
            <h3 className="rt-h mt-1.5 text-lg font-bold text-ink">{card.title}</h3>
            <ul className="mt-3 space-y-1.5">
              {card.points.map((pt) => (
                <li key={pt} className="flex items-center gap-2 text-xs text-mute sm:text-sm">
                  {card.positive ? (
                    <Check className="size-3.5 shrink-0 text-up" aria-hidden="true" />
                  ) : (
                    <X className="size-3.5 shrink-0 text-down" aria-hidden="true" />
                  )}
                  <span className={card.positive ? "text-ink" : "text-mute"}>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {i === 0 && (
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
      ))}
    </div>
  );
}
