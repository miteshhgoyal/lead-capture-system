"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useInView } from "../hooks/useInView";
import { useParkedSpring } from "../hooks/useParkedSpring";
import { usePointerDrag } from "../hooks/usePointerDrag";

export interface OrbitCardItem {
  id: string;
  label: string;
  title: string;
  detail: string;
}

/**
 * Adapted from Carousel: continuous non-modulo turn index + vertical depth lift
 * on desktop, parking when off-screen, with a clean scrollable grid fallback on mobile/reduced-motion.
 */
export function OrbitCardRing({
  items = NEUTRAL_WIDGET_DEFAULTS.orbitItems,
  spin = "manual",
  float = false,
  depth: depthMode = "deep",
  className = "",
}: {
  items?: readonly OrbitCardItem[];
  spin?: "manual" | "slow";
  float?: boolean;
  depth?: "deep" | "flat";
  className?: string;
}) {
  const list = items.length >= 3 ? items : NEUTRAL_WIDGET_DEFAULTS.orbitItems;
  const hostRef = useRef<HTMLDivElement>(null);
  const inView = useInView(hostRef);
  const reduced = usePrefersReducedMotion();
  const [turn, setTurn] = useState(0);
  const smoothTurn = useParkedSpring(turn, { stiffness: 0.14, decay: 0.76, instant: reduced || !inView });

  const { dragging, onPointerDown } = usePointerDrag({
    disabled: reduced,
    rubberLimit: 240,
    onEnd: ({ dx, cancelled }) => {
      if (cancelled) return;
      if (Math.abs(dx) > 28) {
        setTurn((t) => t + (dx < 0 ? 1 : -1));
      }
    },
  });

  useEffect(() => {
    if (spin !== "slow" || reduced || !inView || dragging) return;
    const id = window.setInterval(() => {
      setTurn((t) => t + 1);
    }, 5200);
    return () => window.clearInterval(id);
  }, [spin, reduced, inView, dragging]);

  const stepDeg = 360 / list.length;

  return (
    <div ref={hostRef} className={className}>
      {/* Mobile & reduced-motion clean responsive grid */}
      <div className="grid grid-cols-1 gap-3 sm:hidden">
        {list.map((item) => (
          <div key={item.id} className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-4 shadow-sm">
            <span className="pro-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
              {item.label}
            </span>
            <h3 className="rt-h mt-1 text-base font-semibold text-ink">{item.title}</h3>
            <p className="mt-1 text-xs text-mute">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Desktop / tablet turntable ring */}
      <div className="hidden sm:block">
        <div
          onPointerDown={onPointerDown}
          className={`relative mx-auto h-[260px] w-full max-w-[540px] select-none overflow-visible ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{ touchAction: "pan-y" }}
        >
          {list.map((item, i) => {
            const angleDeg = (i - smoothTurn) * stepDeg;
            const rad = (angleDeg * Math.PI) / 180;
            const depthVal = (Math.cos(rad) + 1) / 2;
            const x = Math.sin(rad) * 165;
            const yOffset = float ? Math.sin(rad * 2) * 6 : 0;
            const y = (1 - depthVal) * (depthMode === "flat" ? -12 : -28) + yOffset;
            const scale = (depthMode === "flat" ? 0.78 : 0.62) + depthVal * (depthMode === "flat" ? 0.22 : 0.38);
            const zIndex = Math.round(depthVal * 100);
            const opacity = 0.35 + depthVal * 0.65;

            return (
              <div
                key={item.id}
                style={{
                  zIndex,
                  opacity,
                  transform: `translate3d(calc(-50% + ${x.toFixed(1)}px), ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                }}
                className="absolute left-1/2 top-10 w-[230px] rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 shadow-lg"
              >
                <span className="pro-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
                  {item.label}
                </span>
                <h3 className="rt-h mt-2 text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-mute">{item.detail}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setTurn((t) => t - 1)}
            aria-label="Rotate ring left"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-hairline bg-card text-ink transition hover:border-accent"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setTurn((t) => t + 1)}
            aria-label="Rotate ring right"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-hairline bg-card text-ink transition hover:border-accent"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
