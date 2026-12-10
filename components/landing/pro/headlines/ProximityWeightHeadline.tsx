"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { usePointerFine } from "../hooks/usePointerFine";

/**
 * Adapted from VariableProximity: shifts font weight (400..850) and accent tint
 * near the pointer on desktop pointer-fine devices. Falls back to static DOM H1 on mobile/reduced-motion.
 */
export function ProximityWeightHeadline({
  text,
  radius = 120,
  className = "",
}: {
  text: string;
  radius?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const fine = usePointerFine();
  const rootRef = useRef<HTMLHeadingElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const interactive = fine && !reduced;

  useEffect(() => {
    if (!interactive) return;
    const root = rootRef.current;
    if (!root) return;

    let raf = 0;
    let active = false;
    let px = 0;
    let py = 0;
    const levels = new Float32Array(letterRefs.current.length);

    const tick = () => {
      raf = 0;
      let moving = false;
      const letters = letterRefs.current;

      for (let i = 0; i < letters.length; i++) {
        const el = letters[i];
        if (!el) continue;
        let target = 0;
        if (active) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist < radius) {
            const norm = 1 - dist / radius;
            target = norm * norm;
          }
        }
        const cur = levels[i] ?? 0;
        const next = cur + (target - cur) * 0.22;
        const settled = Math.abs(target - next) < 0.01 ? target : next;
        if (settled !== next) moving = moving || false;
        else moving = true;
        levels[i] = settled;

        const w = Math.round(550 + settled * 350);
        el.style.fontWeight = String(w);
        el.style.fontVariationSettings = `'wght' ${w}`;
        el.style.color =
          settled > 0.04
            ? `color-mix(in oklab, var(--ink) ${((1 - settled * 0.65) * 100).toFixed(0)}%, var(--accent-text, var(--accent)))`
            : "";
      }

      if (moving || active) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      active = true;
      wake();
    };

    const onLeave = () => {
      active = false;
      wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, radius, text]);

  if (!interactive) {
    return (
      <h1 className={`rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08] ${className}`.trim()}>
        {text}
      </h1>
    );
  }

  const words = text.split(" ");
  let cursor = 0;

  return (
    <h1
      ref={rootRef}
      className={`rt-h text-3xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08] ${className}`.trim()}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, wi) => (
        <span key={wi} aria-hidden="true" className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch) => {
            const idx = cursor++;
            return (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                className="inline-block transition-colors duration-75"
              >
                {ch}
              </span>
            );
          })}
          {wi < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </h1>
  );
}
