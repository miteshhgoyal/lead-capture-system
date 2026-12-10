"use client";

import { useState } from "react";

export interface AgendaBlock {
  slot: string;
  title: string;
  detail: string;
}

const DEFAULT_AGENDA: readonly AgendaBlock[] = [
  { slot: "MIN 00–20", title: "Core Mental Model & Clean Setup", detail: "Strip out noisy guesswork and frame key principles from zero." },
  { slot: "MIN 20–50", title: "Live Historical Walkthrough", detail: "Watch step-by-step decisions unfold cleanly on real charts and examples." },
  { slot: "MIN 50–70", title: "Checklist & Risk Parameters", detail: "Apply predefined limits and export the structured session worksheet." },
  { slot: "MIN 70–90", title: "Open Mentor Q&A", detail: "Bring your specific questions for direct live answers before wrapping up." },
];

/** Expandable ruled workshop agenda timeline with active time-block rail. */
export function SessionAgendaTimeline({
  blocks = DEFAULT_AGENDA,
  className = "",
}: {
  blocks?: readonly AgendaBlock[];
  className?: string;
}) {
  const [active, setActive] = useState(0);

  return (
    <div className={`space-y-2.5 ${className}`.trim()}>
      {blocks.map((b, i) => {
        const isOpen = active === i;
        return (
          <div
            key={b.slot}
            className={`rounded-[var(--radius-xl,0.75rem)] border transition-colors ${
              isOpen ? "border-accent/50 bg-card shadow-xs" : "border-hairline bg-card/60"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setActive(i)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <span
                  className="pro-mono shrink-0 rounded-md bg-bg-alt px-2 py-1 text-[11px] font-bold"
                  style={{ color: isOpen ? "var(--accent-text, var(--accent))" : undefined }}
                >
                  {b.slot}
                </span>
                <span className="rt-h text-sm font-bold text-ink">{b.title}</span>
              </div>
              <span className="text-xs font-semibold text-mute">{isOpen ? "Active" : "Inspect"}</span>
            </button>
            {isOpen ? (
              <p className="border-t border-hairline px-4 py-3 text-xs leading-relaxed text-mute sm:text-sm">
                {b.detail}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
