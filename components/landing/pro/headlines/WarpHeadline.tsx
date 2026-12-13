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
  lens = "bulge",
  chromatic = false,
  idleDrift = false,
  className = "",
}: {
  text: string;
  eyebrow?: string;
  lens?: "bulge" | "pinch" | "swirl";
  chromatic?: boolean;
  idleDrift?: boolean;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const fine = usePointerFine();
  const [shift, setShift] = useState(0);

  const words = text.trim().split(/\s+/);
  const tailIndex = Math.max(0, words.length - Math.min(2, Math.floor(words.length / 3)));
  const lead = words.slice(0, tailIndex).join(" ");
  const accentTail = words.slice(tailIndex).join(" ");

  const warpTransform = () => {
    if (!fine || reduced) return undefined;
    if (shift === 0 && !idleDrift) return undefined;
    const s = shift !== 0 ? shift : 0.14;
    if (lens === "pinch") {
      return `perspective(600px) scaleX(${(1 - Math.abs(s) * 0.06).toFixed(3)}) skewX(${(s * 5).toFixed(2)}deg)`;
    }
    if (lens === "swirl") {
      return `perspective(600px) rotateZ(${(s * -3.5).toFixed(2)}deg) rotateY(${(s * 7).toFixed(2)}deg)`;
    }
    return `perspective(600px) rotateY(${(s * 6).toFixed(2)}deg) skewX(${(s * -3).toFixed(2)}deg)`;
  };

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
          className="pro-mono mb-3 inline-block rounded-full border border-hairline bg-card/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {eyebrow}
        </span>
      ) : null}
      <h1 className="rt-h pro-hero-display font-semibold text-ink">
        {lead ? <span>{lead} </span> : null}
        <span
          className="relative inline-block transition-transform duration-200 ease-out"
          style={{
            color: "var(--accent-text, var(--accent))",
            transform: warpTransform(),
            textShadow:
              chromatic && !reduced
                ? "1px 0 0 color-mix(in oklab, var(--accent-2, var(--accent)) 45%, transparent), -1px 0 0 color-mix(in oklab, var(--ink) 25%, transparent)"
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
              d={lens === "pinch" ? "M 2 9 Q 110 2, 218 9" : "M 2 7 Q 55 1, 110 7 T 218 7"}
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
