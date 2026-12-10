"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { usePointerFine } from "../hooks/usePointerFine";

const LazyAsciiCanvas = dynamic(() => import("./AsciiMonogramCanvas"), {
  ssr: false,
  loading: () => null,
});

/**
 * Heavy Tier (lazy-loaded client island): decorative ASCII monogram emblem.
 * Adapted from ASCIIText: NEVER the sole accessible copy, desktop pointer-fine after idle only,
 * static CSS monogram fallback on mobile, SSR, or prefers-reduced-motion. Zero external deps (~1.5 KB gzip).
 */
export function AsciiMonogramAccent({
  label,
  subtitle = "LIVE SESSION",
  className = "",
}: {
  label: string;
  subtitle?: string;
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

  const monogram = label.slice(0, 4).toUpperCase();

  return (
    <div
      className={`relative flex h-44 items-center justify-center overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-4 ${className}`.trim()}
    >
      <span className="sr-only">{label} — {subtitle}</span>
      {ready ? (
        <LazyAsciiCanvas label={monogram} />
      ) : (
        <div aria-hidden="true" className="flex flex-col items-center justify-center text-center">
          <span className="pro-mono text-4xl font-extrabold tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            {monogram}
          </span>
          <span className="pro-mono mt-1 text-[10px] uppercase tracking-[0.2em] text-mute">{subtitle}</span>
        </div>
      )}
    </div>
  );
}
