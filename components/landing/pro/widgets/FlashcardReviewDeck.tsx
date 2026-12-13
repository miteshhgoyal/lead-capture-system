"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";

export interface ReviewFlashcard {
  topic: string;
  mistake: string;
  principle: string;
}

/**
 * Interactive flip flashcard review deck: turns common traps into clear principles.
 */
export function FlashcardReviewDeck({
  cards = NEUTRAL_WIDGET_DEFAULTS.flashcards,
  cardStyle = "bordered",
  indicator = "dots",
  className = "",
}: {
  cards?: readonly ReviewFlashcard[];
  cardStyle?: "bordered" | "inverted";
  indicator?: "dots" | "fraction";
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const list = cards.length > 0 ? cards : NEUTRAL_WIDGET_DEFAULTS.flashcards;
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const card = list[idx] ?? list[0];
  const step = (delta: number) => {
    setFlipped(false);
    setIdx((prev) => (prev + delta + list.length) % list.length);
  };

  const invertedBg = cardStyle === "inverted";

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-2xs ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {flipped ? "PRINCIPLE" : "COMMON TRAP"} · {card.topic}
        </span>
        <span className="pro-mono text-xs text-mute">
          {idx + 1} / {list.length}
        </span>
      </div>

      <button
        type="button"
        aria-pressed={flipped}
        onClick={() => setFlipped((f) => !f)}
        className={`mt-4 flex min-h-[150px] w-full flex-col justify-between rounded-xl border p-5 text-left transition-all ${
          flipped
            ? invertedBg
              ? "border-ink bg-ink text-bg"
              : "border-accent/50 bg-accent/5 text-ink"
            : "border-hairline bg-bg-alt text-ink"
        }`}
        style={reduced ? undefined : { transitionDuration: "220ms" }}
      >
        <p className={`rt-h text-base font-semibold leading-snug sm:text-lg ${flipped && invertedBg ? "text-bg" : "text-ink"}`}>
          {flipped ? card.principle : card.mistake}
        </p>
        <span
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: flipped && invertedBg ? "var(--bg)" : "var(--accent-text, var(--accent))" }}
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          {flipped ? "Flip back" : "Reveal principle"}
        </span>
      </button>

      <div className="mt-4 flex items-center justify-between gap-2">
        {indicator === "dots" ? (
          <div className="flex items-center gap-1.5">
            {list.map((c, i) => (
              <button
                key={c.topic}
                type="button"
                aria-label={`Card ${i + 1}: ${c.topic}`}
                onClick={() => {
                  setIdx(i);
                  setFlipped(false);
                }}
                className="flex min-h-[36px] min-w-[28px] items-center justify-center"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    i === idx ? "w-5 bg-accent" : "w-2 bg-hairline-strong"
                  }`}
                />
              </button>
            ))}
          </div>
        ) : (
          <span className="pro-mono text-xs text-mute">
            CARD 0{idx + 1} OF 0{list.length}
          </span>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous card"
            onClick={() => step(-1)}
            className="flex size-10 items-center justify-center rounded-lg border border-hairline bg-bg text-ink hover:border-accent"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next card"
            onClick={() => step(1)}
            className="flex size-10 items-center justify-center rounded-lg border border-hairline bg-bg text-ink hover:border-accent"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
