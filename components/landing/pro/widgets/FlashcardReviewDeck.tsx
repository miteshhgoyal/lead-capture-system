"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { usePrefersReducedMotion } from "../../motion/hooks";

export interface ReviewFlashcard {
  topic: string;
  mistake: string;
  principle: string;
}

const DEFAULT_FLASHCARDS: readonly ReviewFlashcard[] = [
  {
    topic: "Entry Timing",
    mistake: "Chasing mid-move breakouts with no clear stop level.",
    principle: "Wait for structure confirmation and anchor risk at invalidation first.",
  },
  {
    topic: "Information Overload",
    mistake: "Stacking five overlapping indicators that give mixed signals.",
    principle: "Work from clean levels, session bias, and one explicit checklist.",
  },
  {
    topic: "Review Habit",
    mistake: "Judging a single outcome instead of rule consistency.",
    principle: "Track process adherence across ten sessions before tuning parameters.",
  },
];

/**
 * Interactive flip flashcard review deck: turns common learner traps into actionable rules
 * with accessible keyboard buttons and clean state swap on reduced-motion.
 */
export function FlashcardReviewDeck({
  cards = DEFAULT_FLASHCARDS,
  className = "",
}: {
  cards?: readonly ReviewFlashcard[];
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const list = cards.length > 0 ? cards : DEFAULT_FLASHCARDS;
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const card = list[idx];
  const step = (delta: number) => {
    setFlipped(false);
    setIdx((prev) => (prev + delta + list.length) % list.length);
  };

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-xs ${className}`.trim()}>
      <div className="flex items-center justify-between gap-2">
        <span
          className="pro-mono text-[10px] font-bold uppercase tracking-widest"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {flipped ? "STRUCTURED RULE" : "COMMON PITFALL"} · {card.topic}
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
          flipped ? "border-accent/50 bg-accent/5" : "border-hairline bg-bg-alt"
        }`}
        style={reduced ? undefined : { transform: flipped ? "rotateX(0deg)" : "rotateX(0deg)" }}
      >
        <p className="rt-h text-base font-bold leading-snug text-ink sm:text-lg">
          {flipped ? card.principle : card.mistake}
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--accent-text, var(--accent))" }}>
          <RotateCw className="size-3.5" aria-hidden="true" />
          {flipped ? "Flip back to pitfall" : "Reveal structured rule"}
        </span>
      </button>

      <div className="mt-4 flex items-center justify-between gap-2">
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
              <span className={`block h-2 rounded-full transition-all ${i === idx ? "w-5 bg-accent" : "w-2 bg-hairline-strong"}`} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous flashcard"
            onClick={() => step(-1)}
            className="flex size-10 items-center justify-center rounded-lg border border-hairline bg-bg text-ink hover:border-accent"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next flashcard"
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
