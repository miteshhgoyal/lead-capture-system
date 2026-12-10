"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";

const DEFAULT_OUTCOMES = [
  "Identify clean market structure & key levels",
  "Calculate exact position size before entering",
  "Avoid chasing extended candles and FOMO setups",
  "Follow a repeatable 15-minute review checklist",
];

/**
 * Adapted from TodoTower: stacked interactive capability checklist cards using crisp CSS
 * slide/settle transitions instead of a heavy rigid-body physics engine.
 */
export function OutcomeChecklistDeck({
  items = DEFAULT_OUTCOMES,
  className = "",
}: {
  items?: readonly string[];
  className?: string;
}) {
  const list = items.length ? items : DEFAULT_OUTCOMES;
  const [checked, setChecked] = useState<string[]>([]);

  const toggle = (label: string) =>
    setChecked((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));

  const remaining = list.filter((x) => !checked.includes(x));

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <span className="pro-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            AFTER THIS SESSION
          </span>
          <h3 className="rt-h mt-0.5 text-base font-bold text-ink">
            What you&apos;ll be able to do ({checked.length}/{list.length})
          </h3>
        </div>
        {checked.length > 0 ? (
          <button
            type="button"
            onClick={() => setChecked([])}
            aria-label="Reset checklist"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-hairline px-3 text-xs font-medium text-mute hover:text-ink"
          >
            <RotateCcw className="size-3" aria-hidden="true" /> Reset
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        {remaining.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => toggle(item)}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-hairline bg-bg px-3.5 py-2.5 text-left text-sm font-medium text-ink shadow-xs transition hover:border-accent"
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md border border-hairline-strong bg-card" />
            <span>{item}</span>
          </button>
        ))}

        {remaining.length === 0 ? (
          <div className="rounded-xl border border-up/30 bg-up/5 p-4 text-center text-xs font-medium text-ink">
            All {list.length} takeaways covered in your live session.
          </div>
        ) : null}
      </div>

      {checked.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-hairline pt-3">
          {checked.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-ink"
            >
              <Check className="size-3 text-accent" aria-hidden="true" />
              <span className="max-w-[200px] truncate">{item}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
