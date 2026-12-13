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
  falloff = "exponential",
  idleWave = false,
  lift = false,
  className = "",
}: {
  text: string;
  radius?: number;
  falloff?: "linear" | "exponential" | "gaussian";
  idleWave?: boolean;
  lift?: boolean;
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
    let visible = true;
    let px = 0;
    let py = 0;
    let phase = 0;
    const levels = new Float32Array(letterRefs.current.length);

    const tick = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      let moving = false;
      phase += 0.05;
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
            target =
              falloff === "linear"
                ? norm
                : falloff === "gaussian"
                  ? Math.exp(-((dist / (radius * 0.5)) ** 2))
                  : norm * norm;
          }
        } else if (idleWave) {
          target = (Math.sin(phase - i * 0.35) + 1) * 0.16;
        }
        const cur = levels[i] ?? 0;
        const next = cur + (target - cur) * 0.22;
        const settled = Math.abs(target - next) < 0.01 ? target : next;
        if (settled !== next) moving = moving || false;
        else moving = true;
        levels[i] = settled;

        const w = Math.round(520 + settled * 360);
        el.style.fontWeight = String(w);
        el.style.fontVariationSettings = `'wght' ${w}`;
        if (lift) {
          el.style.transform = settled > 0.03 ? `translateY(${(-settled * 4).toFixed(1)}px)` : "";
        }
        el.style.color =
          settled > 0.04
            ? `color-mix(in oklab, var(--ink) ${((1 - settled * 0.65) * 100).toFixed(0)}%, var(--accent-text, var(--accent)))`
            : "";
      }

      if (moving || active || idleWave) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && idleWave) wake();
    });
    io.observe(root);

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
    if (idleWave) wake();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, radius, falloff, idleWave, lift]);

  if (!interactive) {
    return (
      <h1 className={`rt-h pro-hero-display font-semibold text-ink ${className}`.trim()}>
        {text}
      </h1>
    );
  }

  let charCounter = 0;
  const words = text.split(" ");
  return (
    <h1
      ref={rootRef}
      aria-label={text}
      className={`rt-h pro-hero-display font-semibold text-ink ${className}`.trim()}
    >
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap">
          {word.split("").map((ch) => {
            const idx = charCounter++;
            return (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                aria-hidden="true"
                className="inline-block transition-colors duration-75"
              >
                {ch}
              </span>
            );
          })}
          {wIdx < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </h1>
  );
}
