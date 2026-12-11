"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { usePointerFine } from "../hooks/usePointerFine";

const LazyAsciiCanvas = dynamic(() => import("./AsciiMonogramCanvas"), {
  ssr: false,
  loading: () => null,
});

function formatAsciiDisplayLabel(raw: string): string {
  const clean = raw.trim().toUpperCase();
  if (!clean) return "STUDIO";
  if (clean.length <= 10) return clean;
  const firstWord = clean.split(/\s+/)[0] ?? clean;
  if (firstWord.length >= 3 && firstWord.length <= 10) return firstWord;
  return clean.slice(0, 10);
}

/**
 * Heavy Tier (lazy-loaded client island): decorative ASCII monogram emblem.
 * Adapted from ASCIIText: NEVER the sole accessible copy, desktop pointer-fine after idle only,
 * static CSS monogram fallback on mobile, SSR, or prefers-reduced-motion. Zero external deps (~1.5 KB gzip).
 */
export function AsciiMonogramAccent({
  label,
  subtitle = "EDITION SPEC",
  charset = "rampA",
  mode = "card",
  waves = true,
  scramble = false,
  className = "",
}: {
  label: string;
  subtitle?: string;
  charset?: "rampA" | "rampB";
  mode?: "card" | "hero";
  waves?: boolean;
  scramble?: boolean;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const fine = usePointerFine();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced || !fine) return;
    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, [reduced, fine]);

  const displayLabel = formatAsciiDisplayLabel(label);
  const frameSize = mode === "hero" ? "min-h-[240px] sm:min-h-[280px] w-full p-6" : "h-44 p-4";

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card ${frameSize} ${className}`.trim()}
    >
      <span className="sr-only">
        {label} — {subtitle}
      </span>
      {ready ? (
        <LazyAsciiCanvas
          label={displayLabel}
          charset={charset}
          mode={mode}
          waves={waves}
          scramble={scramble}
        />
      ) : (
        <div aria-hidden="true" className="flex flex-col items-center justify-center text-center">
          <span
            className={`pro-mono font-extrabold tracking-widest ${mode === "hero" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"}`}
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {displayLabel}
          </span>
          <span className="pro-mono mt-1.5 text-[10px] uppercase tracking-[0.2em] text-mute">
            {subtitle}
          </span>
        </div>
      )}
    </div>
  );
}
