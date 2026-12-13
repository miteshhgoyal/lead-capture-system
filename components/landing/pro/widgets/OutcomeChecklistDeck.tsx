"use client";

import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

/**
 * Adapted from TodoTower: interactive capability checklist supporting `mode` ("list" | "stack-fall")
 * and `accentCheck` variants using crisp CSS transitions.
 */
export function OutcomeChecklistDeck({
  items = NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist.items,
  eyebrow = NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist.eyebrow,
  heading = NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist.heading,
  doneText = NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist.doneText,
  mode = "list",
  accentCheck = true,
  className = "",
}: {
  items?: readonly string[];
  eyebrow?: string;
  heading?: string;
  doneText?: string;
  mode?: "list" | "stack-fall";
  accentCheck?: boolean;
  className?: string;
}) {
  const list = items.length ? items : NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist.items;
  const [checked, setChecked] = useState<string[]>([]);

  const toggle = (label: string) =>
    setChecked((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));

  const remaining = list.filter((x) => !checked.includes(x));

  return (
    <div className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 sm:p-6 ${className}`.trim()}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <span
            className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {eyebrow}
          </span>
          <h3 className="rt-h mt-0.5 text-base font-semibold text-ink">
            {heading} ({checked.length}/{list.length})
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

      <div className={mode === "stack-fall" ? "space-y-1.5" : "space-y-2"}>
        {remaining.map((item, idx) => (
          <button
            key={item}
            type="button"
            onClick={() => toggle(item)}
            style={
              mode === "stack-fall"
                ? { transform: `rotate(${((idx % 3) - 1) * 0.6}deg)` }
                : undefined
            }
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-hairline bg-bg px-3.5 py-2.5 text-left text-sm font-medium text-ink shadow-2xs transition hover:border-accent"
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md border border-hairline-strong bg-card" />
            <span>{item}</span>
          </button>
        ))}

        {remaining.length === 0 ? (
          <div className="rounded-xl border border-up/30 bg-up/5 p-4 text-center text-xs font-medium text-ink">
            {doneText}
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
              <Check
                className={`size-3 ${accentCheck ? "text-accent" : "text-ink"}`}
                aria-hidden="true"
              />
              <span className="max-w-[200px] truncate">{item}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
