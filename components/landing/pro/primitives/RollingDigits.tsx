"use client";

import { useEffect, useRef } from "react";

/**
 * Place-indexed digit display: digits are keyed from the right so unchanged places stay still
 * while changed digits smoothly enter from above or below using CSS animations.
 */
export function RollingDigits({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const prevRef = useRef<string>(value);
  const up = value >= prevRef.current;

  useEffect(() => {
    prevRef.current = value;
  }, [value]);

  const chars = value.split("");
  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`.trim()} aria-label={value}>
      {chars.map((ch, i) => {
        const place = chars.length - 1 - i;
        const isDigit = /[0-9]/.test(ch);
        if (!isDigit) {
          return (
            <span key={`sym-${place}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span
            key={`place-${place}-${ch}`}
            aria-hidden="true"
            className="pro-roll-digit inline-block"
            data-dir={up ? "up" : "down"}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}
