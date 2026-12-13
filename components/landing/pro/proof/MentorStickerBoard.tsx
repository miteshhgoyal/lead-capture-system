"use client";

import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";

/** Sticker badge strip tuned to partner contrast tokens. */
export function MentorStickerBoard({
  items = NEUTRAL_WIDGET_DEFAULTS.stickers,
  tilt = "organic",
  badgeTone = "mixed",
  className = "",
}: {
  items?: readonly { text: string; tilt: string }[];
  tilt?: "organic" | "level";
  badgeTone?: "mixed" | "mono";
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`.trim()}>
      {items.map((st, idx) => {
        const useAccent = badgeTone === "mixed" && idx === 0;
        return (
          <span
            key={st.text}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-transform duration-200 hover:-translate-y-0.5 ${
              useAccent
                ? "border-accent bg-accent text-accent-ink"
                : "border-hairline-strong bg-card text-ink"
            }`}
            style={{
              transform: reduced || tilt === "level" ? undefined : `rotate(${st.tilt})`,
            }}
          >
            <span
              className={`size-2 rounded-full ${useAccent ? "bg-accent-ink" : "bg-accent"}`}
              aria-hidden="true"
            />
            {st.text}
          </span>
        );
      })}
    </div>
  );
}
