"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { usePointerDrag } from "../hooks/usePointerDrag";

export interface ModuleDeckCard {
  id: string;
  tag: string;
  title: string;
  summary: string;
}

/**
 * Adapted from CardSwap: slot-index depth stacking without preserve-3d,
 * pointer-capture rubber-band drag on the front card, and accessible button controls.
 */
export function ModuleCardDeck({
  cards = NEUTRAL_WIDGET_DEFAULTS.deckCards,
  auto = false,
  skew = "subtle",
  className = "",
}: {
  cards?: readonly ModuleDeckCard[];
  auto?: boolean;
  skew?: "subtle" | "dramatic" | "flat";
  className?: string;
}) {
  const items = cards.length >= 2 ? cards : NEUTRAL_WIDGET_DEFAULTS.deckCards;
  const [order, setOrder] = useState<string[]>(() => items.map((c) => c.id));
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const reduced = usePrefersReducedMotion();

  const advance = () => setOrder((prev) => [...prev.slice(1), prev[0]]);
  const retreat = () => setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, -1)]);

  const { dragging, onPointerDown } = usePointerDrag({
    disabled: reduced,
    rubberLimit: 120,
    onMove: ({ dx, dy }) => setDragOffset({ x: dx, y: dy }),
    onEnd: ({ dx, dy, quick, cancelled }) => {
      setDragOffset(null);
      const far = Math.hypot(dx, dy);
      if (!cancelled && (far < 6 || far > 56 || (quick && far > 20))) {
        advance();
      }
    },
  });

  useEffect(() => {
    if (!auto || reduced || dragging) return;
    const id = window.setInterval(() => {
      setOrder((prev) => [...prev.slice(1), prev[0]]);
    }, 4500);
    return () => window.clearInterval(id);
  }, [auto, reduced, dragging]);

  const frontId = order[0];
  const activeIdx = Math.max(0, items.findIndex((c) => c.id === frontId));
  const xMult = skew === "flat" ? 0 : skew === "dramatic" ? 20 : 14;
  const yMult = skew === "flat" ? 4 : skew === "dramatic" ? 15 : 11;

  return (
    <div className={`select-none ${className}`.trim()}>
      <div
        className="relative mx-auto h-[250px] w-full max-w-[330px] sm:h-[270px] sm:max-w-[360px]"
        style={{ perspective: "900px" }}
      >
        {items.map((card) => {
          const slotIdx = order.indexOf(card.id);
          const isFront = slotIdx === 0;
          const stepX = slotIdx * xMult;
          const stepY = -slotIdx * yMult;
          const scale = Math.max(0.84, 1 - slotIdx * 0.055);
          const dragTransform =
            isFront && dragOffset
              ? `translate3d(${dragOffset.x.toFixed(1)}px, ${dragOffset.y.toFixed(1)}px, 0) rotate(${(dragOffset.x * 0.04).toFixed(2)}deg)`
              : `translate3d(${stepX}px, ${stepY}px, 0) scale(${scale})`;

          return (
            <div
              key={card.id}
              onPointerDown={isFront ? onPointerDown : undefined}
              style={{
                zIndex: items.length - slotIdx,
                transform: dragTransform,
                transition:
                  isFront && dragging
                    ? "none"
                    : reduced
                      ? "none"
                      : "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease",
                opacity: slotIdx > 3 ? 0 : 1 - slotIdx * 0.12,
                touchAction: isFront ? "none" : "auto",
              } as CSSProperties}
              className={`pro-sheen absolute inset-x-0 bottom-0 top-6 flex flex-col justify-between rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5 pl-6 shadow-[var(--shadow)] ${
                isFront ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
              }`}
              aria-hidden={!isFront}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-2.5 top-0 w-px bg-hairline-strong/70"
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="pro-mono rounded-md bg-accent/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider"
                    style={{ color: "var(--accent-text, var(--accent))" }}
                  >
                    {card.tag}
                  </span>
                  <span className="pro-mono text-[11px] font-medium tabular-nums text-mute">
                    0{slotIdx + 1}/0{items.length}
                  </span>
                </div>
                <h3 className="rt-h mt-3.5 text-lg font-semibold leading-snug tracking-tight text-ink">{card.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-mute sm:text-sm">{card.summary}</p>
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-3 text-[11px] text-mute">
                <span className="pro-mono text-[10px] uppercase tracking-wider">Drag or tap next</span>
                <span className="h-1.5 w-16 overflow-hidden rounded-full bg-hairline">
                  <span
                    className="block h-full rounded-full bg-accent transition-all duration-300"
                    style={{ width: `${((items.indexOf(card) + 1) / items.length) * 100}%` }}
                  />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={retreat}
          aria-label="Previous card"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-hairline bg-card text-ink transition hover:border-accent"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <span className="text-xs font-medium tabular-nums text-mute">
          {activeIdx + 1} of {items.length}
        </span>
        <button
          type="button"
          onClick={advance}
          aria-label="Next card"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-hairline bg-card text-ink transition hover:border-accent"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
