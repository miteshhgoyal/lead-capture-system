"use client";

import { useState } from "react";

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
  const [dirState, setDirState] = useState<{ prev: string; up: boolean }>({ prev: value, up: true });
  if (dirState.prev !== value) {
    setDirState({ prev: value, up: value >= dirState.prev });
  }
  const up = dirState.up;

  const chars = value.split("");
  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`.trim()}>
      <span className="sr-only">{value}</span>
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
