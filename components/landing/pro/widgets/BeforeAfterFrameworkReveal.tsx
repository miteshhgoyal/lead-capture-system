"use client";

import { useRef, useState, type PointerEvent } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

/**
 * Interactive Before/After split-curtain comparison:
 * pointer scrubbing + draggable divider + accessible keyboard range slider.
 */
export function BeforeAfterFrameworkReveal({
  beforeTitle = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.beforeTitle,
  beforePoints = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.beforePoints,
  afterTitle = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.afterTitle,
  afterPoints = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.afterPoints,
  headerLabel = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.header,
  beforeLabel = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.beforeLabel,
  afterLabel = NEUTRAL_WIDGET_DEFAULTS.beforeAfter.afterLabel,
  initialSplit = 50,
  handleStyle = "pill",
  className = "",
}: {
  beforeTitle?: string;
  beforePoints?: readonly string[];
  afterTitle?: string;
  afterPoints?: readonly string[];
  headerLabel?: string;
  beforeLabel?: string;
  afterLabel?: string;
  initialSplit?: number;
  handleStyle?: "pill" | "line";
  className?: string;
}) {
  const [split, setSplit] = useState(initialSplit);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.round(((clientX - rect.left) / rect.width) * 100);
    setSplit(Math.min(88, Math.max(12, pct)));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-4 shadow-[var(--shadow)] sm:p-5 ${className}`.trim()}
    >
      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
        <span className="pro-mono font-semibold uppercase tracking-wider text-mute">{headerLabel}</span>
        <span
          className="pro-mono font-semibold tabular-nums"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          Drag ↔ {split}% / {100 - split}%
        </span>
      </div>

      {/* Desktop interactive split curtain */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative hidden h-[280px] select-none overflow-hidden rounded-[var(--radius-xl,0.75rem)] border border-hairline sm:block cursor-ew-resize touch-pan-y"
      >
        <div
          className="absolute inset-0 flex flex-col justify-center px-8 py-6 text-right items-end"
          style={{ backgroundColor: "var(--accent)", color: "var(--accent-ink)" }}
        >
          <span className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em] opacity-80">{afterLabel}</span>
          <h4 className="rt-h mt-1 text-2xl font-semibold tracking-tight">{afterTitle}</h4>
          <ul className="mt-4 w-[58%] space-y-2.5 text-sm">
            {afterPoints.map((p) => (
              <li key={p} className="border-b border-current/20 pb-1.5 font-medium">
                {p} ✓
              </li>
            ))}
          </ul>
        </div>

        <div
          className="absolute inset-0 flex flex-col justify-center bg-bg-alt px-8 py-6 text-ink"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <span className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">{beforeLabel}</span>
          <h4 className="rt-h mt-1 text-2xl font-semibold tracking-tight text-ink">{beforeTitle}</h4>
          <ul className="mt-4 w-[58%] space-y-2.5 text-sm text-mute">
            {beforePoints.map((p) => (
              <li key={p} className="border-b border-hairline pb-1.5">
                × {p}
              </li>
            ))}
          </ul>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-card shadow-sm"
          style={{ left: `${split}%` }}
        >
          {handleStyle === "pill" ? (
            <span className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-hairline-strong bg-card text-sm font-semibold text-ink shadow-md">
              ↔
            </span>
          ) : null}
        </div>
      </div>

      {/* Mobile clean stacked fallback */}
      <div className="grid grid-cols-1 gap-3 sm:hidden">
        <div className="rounded-xl border border-hairline bg-bg-alt p-4">
          <div className="pro-mono text-[10px] font-semibold uppercase tracking-wider text-mute">{beforeLabel}</div>
          <h4 className="rt-h mt-1 text-base font-semibold text-ink">{beforeTitle}</h4>
          <ul className="mt-3 space-y-2 text-xs text-mute">
            {beforePoints.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span aria-hidden="true">×</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-accent/40 bg-accent/8 p-4">
          <div
            className="pro-mono text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {afterLabel}
          </div>
          <h4 className="rt-h mt-1 text-base font-semibold text-ink">{afterTitle}</h4>
          <ul className="mt-3 space-y-2 text-xs text-ink">
            {afterPoints.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span aria-hidden="true" style={{ color: "var(--accent-text, var(--accent))" }}>
                  ✓
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3.5 hidden sm:block">
        <label className="flex items-center justify-between text-[11px] font-medium text-mute">
          <span>{beforeLabel}</span>
          <span>{afterLabel}</span>
        </label>
        <input
          type="range"
          min={12}
          max={88}
          value={split}
          aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
          onChange={(e) => setSplit(Number(e.target.value))}
          className="mt-1 h-1.5 w-full cursor-pointer accent-[var(--accent)]"
        />
      </div>
    </div>
  );
}
