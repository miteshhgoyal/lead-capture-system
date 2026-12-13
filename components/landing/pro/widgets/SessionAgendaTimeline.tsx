"use client";

import { useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

export interface AgendaBlock {
  slot: string;
  title: string;
  detail: string;
}

/** Expandable ruled timeline with density and index-badge style axes. */
export function SessionAgendaTimeline({
  blocks = NEUTRAL_WIDGET_DEFAULTS.agenda,
  density = "compact",
  indexStyle = "badge",
  className = "",
}: {
  blocks?: readonly AgendaBlock[];
  density?: "compact" | "spacious";
  indexStyle?: "badge" | "plain";
  className?: string;
}) {
  const [active, setActive] = useState(0);

  return (
    <div className={`${density === "spacious" ? "space-y-4" : "space-y-2.5"} ${className}`.trim()}>
      {blocks.map((b, i) => {
        const isOpen = active === i;
        return (
          <div
            key={b.slot}
            className={`rounded-[var(--radius-xl,0.75rem)] border transition-colors ${
              isOpen ? "border-accent/50 bg-card shadow-2xs" : "border-hairline bg-card/60"
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setActive(i)}
              className={`flex w-full items-center justify-between gap-3 px-4 text-left ${
                density === "spacious" ? "min-h-[60px] py-4" : "min-h-[52px] py-3"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`pro-mono shrink-0 text-[11px] font-semibold ${
                    indexStyle === "badge" ? "rounded-md bg-bg-alt px-2 py-1" : "text-mute"
                  }`}
                  style={{ color: isOpen ? "var(--accent-text, var(--accent))" : undefined }}
                >
                  {b.slot}
                </span>
                <span className="rt-h text-sm font-semibold text-ink">{b.title}</span>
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
