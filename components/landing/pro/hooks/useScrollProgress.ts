"use client";

import { useEffect, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Scroll progress [0..1] across an element (or full document when `targetRef` is omitted),
 * throttled with requestAnimationFrame that parks when idle.
 */
export function useScrollProgress(targetRef?: RefObject<HTMLElement | null>, enabled = true): number {
  const [progress, setProgress] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!enabled || reduced) {
      setProgress(reduced ? 1 : 0);
      return;
    }

    let raf = 0;
    const read = () => {
      raf = 0;
      const el = targetRef?.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const total = rect.height + vh;
        const p = total > 0 ? clamp((vh - rect.top) / total, 0, 1) : 0;
        setProgress(p);
      } else {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? clamp(window.scrollY / max, 0, 1) : 0);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [targetRef, enabled, reduced]);

  return progress;
}
