"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { usePointerFine } from "../hooks/usePointerFine";

/**
 * Adapted from WarpText (samples.txt): kinetic optical-wave highlight & subtle
 * SVG displacement underline paired with crisp, accessible DOM <h1> text.
 * Zero WebGL shader traps; static under reduced-motion and coarse touch devices.
 */
export function WarpHeadline({
  text,
  eyebrow,
  className = "",
}: {
  text: string;
  eyebrow?: string;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const fine = usePointerFine();
  const [shift, setShift] = useState(0);

  const words = text.trim().split(/\s+/);
  const tailIndex = Math.max(0, words.length - Math.min(2, Math.floor(words.length / 3)));
  const lead = words.slice(0, tailIndex).join(" ");
  const accentTail = words.slice(tailIndex).join(" ");

  return (
    <div
      className={`relative ${className}`.trim()}
      onPointerMove={
        fine && !reduced
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
              setShift(nx);
            }
          : undefined
      }
      onPointerLeave={() => setShift(0)}
    >
      {eyebrow ? (
        <span
          className="pro-mono mb-3 inline-block rounded-full border border-hairline bg-card/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {eyebrow}
        </span>
      ) : null}
      <h1 className="rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[52px] lg:leading-[1.08]">
        {lead ? <span>{lead} </span> : null}
        <span
          className="relative inline-block transition-transform duration-200 ease-out"
          style={{
            color: "var(--accent-text, var(--accent))",
            transform:
              fine && !reduced
                ? `perspective(600px) rotateY(${(shift * 6).toFixed(2)}deg) skewX(${(shift * -3).toFixed(2)}deg)`
                : undefined,
          }}
        >
          {accentTail}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 12"
            preserveAspectRatio="none"
            className="mt-1 block h-2.5 w-full overflow-visible"
          >
            <path
              d="M 2 7 Q 55 1, 110 7 T 218 7"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </h1>
    </div>
  );
}
