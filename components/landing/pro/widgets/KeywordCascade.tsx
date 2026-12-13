"use client";

import { useRef, useState } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useInView } from "../hooks/useInView";

/**
 * Adapted from FallingText: staggered CSS spring drop supporting `variant`, `split`, `trigger`, and `order`.
 */
export function KeywordCascade({
  words = NEUTRAL_WIDGET_DEFAULTS.keywords,
  variant = "tiles",
  split = "words",
  trigger = "scroll",
  order = "sequential",
  className = "",
}: {
  words?: readonly string[];
  variant?: "tiles" | "text";
  split?: "words" | "letters";
  trigger?: "scroll" | "click" | "hover";
  order?: "sequential" | "center-out";
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const inView = useInView(hostRef, { once: true, threshold: 0.25 });
  const reduced = usePrefersReducedMotion();
  const [activated, setActivated] = useState(false);

  const tokens = split === "letters" ? words.slice(0, 3).join(" · ").split("") : words;
  const shown =
    reduced || (trigger === "scroll" ? inView : activated || inView);
  const mid = Math.floor(tokens.length / 2);

  return (
    <div
      ref={hostRef}
      onClick={trigger === "click" ? () => setActivated((v) => !v) : undefined}
      onMouseEnter={trigger === "hover" ? () => setActivated(true) : undefined}
      className={`flex flex-wrap items-center justify-center gap-2.5 rounded-[var(--radius-2xl,1rem)] border border-hairline bg-bg-alt/60 p-5 ${className}`.trim()}
    >
      {tokens.map((word, idx) => {
        const delayIdx = order === "center-out" ? Math.abs(idx - mid) : idx;
        const tilt = ((idx % 5) - 2) * (split === "letters" ? 0.5 : 1.4);
        const pillCls =
          variant === "text"
            ? "px-1.5 py-0.5 text-sm font-semibold tracking-tight text-ink border-transparent bg-transparent"
            : idx % 3 === 0
              ? "rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-xs"
              : "rounded-full border border-hairline bg-card px-3.5 py-1.5 text-xs font-semibold text-mute shadow-xs";

        return (
          <span
            key={`${word}-${idx}`}
            style={{
              transitionDelay: reduced ? "0ms" : `${delayIdx * (split === "letters" ? 20 : 55)}ms`,
              transform: shown ? `translateY(0) rotate(${tilt}deg)` : "translateY(-18px) scale(0.94)",
              opacity: shown ? 1 : 0,
            }}
            className={`inline-block transition-all duration-500 ease-out ${pillCls}`}
          >
            {word === " " ? "\u00A0" : word}
          </span>
        );
      })}
    </div>
  );
}
