"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

const DEFAULT_ORBIT_ITEMS: OrbitCardItem[] = [
  { id: "o1", label: "01 · CLARITY", title: "Clean Chart Framework", detail: "Strip away noisy overlays and read price levels directly." },
  { id: "o2", label: "02 · RISK", title: "Fixed-Risk Sizing", detail: "Know your exact stop and position size before every entry." },
  { id: "o3", label: "03 · LIVE", title: "Real Session Reviews", detail: "Walk through live examples with open mentor Q&A." },
  { id: "o4", label: "04 · ROUTINE", title: "Repeatable Checklist", detail: "Leave with a simple pre-session checklist you can apply daily." },
  { id: "o5", label: "05 · COMMUNITY", title: "Notes & Templates", detail: "Access shared chart templates and follow-up recaps." },
];

/**
 * Adapted from Carousel: continuous non-modulo turn index + vertical depth lift
 * on desktop, parking when off-screen, with a clean scrollable grid fallback on mobile/reduced-motion.
 */
export function OrbitCardRing({
  items = DEFAULT_ORBIT_ITEMS,
  className = "",
}: {
  items?: readonly OrbitCardItem[];
  className?: string;
}) {
  const list = items.length >= 3 ? items : DEFAULT_ORBIT_ITEMS;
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

  const stepDeg = 360 / list.length;

  return (
    <div ref={hostRef} className={className}>
      {/* Mobile & reduced-motion clean responsive grid */}
      <div className="grid grid-cols-1 gap-3 sm:hidden">
        {list.map((item) => (
          <div key={item.id} className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-4 shadow-sm">
            <span className="pro-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
              {item.label}
            </span>
            <h3 className="rt-h mt-1 text-base font-bold text-ink">{item.title}</h3>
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
            const depth = (Math.cos(rad) + 1) / 2; // 1 at front, 0 at back
            const x = Math.sin(rad) * 165;
            const y = (1 - depth) * -28; // recedes upward
            const scale = 0.62 + depth * 0.38;
            const zIndex = Math.round(depth * 100);
            const opacity = 0.35 + depth * 0.65;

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
                <span className="pro-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
                  {item.label}
                </span>
                <h3 className="rt-h mt-2 text-base font-bold text-ink">{item.title}</h3>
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
