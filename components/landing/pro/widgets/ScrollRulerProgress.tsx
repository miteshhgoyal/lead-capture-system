"use client";

import { useScrollProgress } from "../hooks/useScrollProgress";

/** Thin ruler-tick scroll progress bar under sticky editorial/technical navbars. */
export function ScrollRulerProgress({ className = "" }: { className?: string }) {
  const progress = useScrollProgress(undefined, true);
  return (
    <div aria-hidden="true" className={`relative h-1.5 w-full overflow-hidden bg-hairline/50 ${className}`.trim()}>
      <div
        className="h-full origin-left bg-accent transition-transform duration-75"
        style={{ transform: `scaleX(${progress.toFixed(3)})` }}
      />
    </div>
  );
}
