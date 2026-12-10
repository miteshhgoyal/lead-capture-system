"use client";

import { usePrefersReducedMotion } from "../../motion/hooks";

const STICKERS = [
  { text: "100% Free Entry", tilt: "-2deg" },
  { text: "Live Open Q&A", tilt: "1.5deg" },
  { text: "Checklist Included", tilt: "-1deg" },
  { text: "Zero Fake Signals", tilt: "2deg" },
] as const;

/** Playful lab-style sticker badge strip tuned to partner contrast tokens. */
export function MentorStickerBoard({
  items = STICKERS,
  className = "",
}: {
  items?: readonly { text: string; tilt: string }[];
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`.trim()}>
      {items.map((st, idx) => (
        <span
          key={st.text}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-xs transition-transform duration-200 hover:-translate-y-0.5 ${
            idx === 0
              ? "border-accent bg-accent text-accent-ink"
              : "border-hairline-strong bg-card text-ink"
          }`}
          style={{
            transform: reduced ? undefined : `rotate(${st.tilt})`,
          }}
        >
          <span
            className={`size-2 rounded-full ${idx === 0 ? "bg-accent-ink" : "bg-accent"}`}
            aria-hidden="true"
          />
          {st.text}
        </span>
      ))}
    </div>
  );
}
