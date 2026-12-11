"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

export interface DragState {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  dragging: boolean;
}

export interface UsePointerDragOptions {
  disabled?: boolean;
  rubberLimit?: number;
  onStart?: () => void;
  onMove?: (state: DragState) => void;
  onEnd?: (state: DragState & { quick: boolean; cancelled: boolean }) => void;
}

/** Rubber-band curve that stays near-linear near zero and saturates smoothly. */
export const rubberBand = (d: number, limit = 160) => limit * Math.tanh(d / limit);

/** Shared pointer-capture drag + velocity estimator with clean window unhook. */
export function usePointerDrag(options: UsePointerDragOptions = {}) {
  const { disabled = false, rubberLimit = 160 } = options;
  const [dragging, setDragging] = useState(false);
  const optsRef = useRef(options);
  useEffect(() => {
    optsRef.current = options;
  });

  const activeRef = useRef<{
    pid: number;
    real: boolean;
    x0: number;
    y0: number;
    t0: number;
    lastX: number;
    lastY: number;
    lastT: number;
    vx: number;
    vy: number;
    scale: number;
  } | null>(null);
  const unhookRef = useRef<() => void>(() => {});

  useEffect(() => () => unhookRef.current(), []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (activeRef.current) {
        unhookRef.current();
        activeRef.current = null;
      }
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const scale = el.offsetWidth ? rect.width / el.offsetWidth || 1 : 1;
      const now = performance.now();

      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* scripted pointer */
      }

      activeRef.current = {
        pid: e.pointerId,
        real: e.nativeEvent.isTrusted,
        x0: e.clientX,
        y0: e.clientY,
        t0: now,
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: now,
        vx: 0,
        vy: 0,
        scale,
      };
      setDragging(true);
      optsRef.current.onStart?.();

      const mine = (ev: PointerEvent) =>
        !!activeRef.current && ev.pointerId === activeRef.current.pid && ev.isTrusted === activeRef.current.real;

      const mv = (ev: PointerEvent) => {
        const s = activeRef.current;
        if (!mine(ev) || !s) return;
        const t = performance.now();
        const dt = Math.max(1, t - s.lastT);
        const rawDx = (ev.clientX - s.x0) / s.scale;
        const rawDy = (ev.clientY - s.y0) / s.scale;
        s.vx = ((ev.clientX - s.lastX) / s.scale / dt) * 1000;
        s.vy = ((ev.clientY - s.lastY) / s.scale / dt) * 1000;
        s.lastX = ev.clientX;
        s.lastY = ev.clientY;
        s.lastT = t;
        optsRef.current.onMove?.({
          dx: rubberBand(rawDx, rubberLimit),
          dy: rubberBand(rawDy, rubberLimit),
          vx: s.vx,
          vy: s.vy,
          dragging: true,
        });
      };

      const up = (ev: PointerEvent) => {
        const s = activeRef.current;
        if (!mine(ev) || !s) return;
        activeRef.current = null;
        unhookRef.current();
        setDragging(false);
        const dx = (ev.clientX - s.x0) / s.scale;
        const dy = (ev.clientY - s.y0) / s.scale;
        const dist = Math.hypot(dx, dy);
        const elapsed = Math.max(1, performance.now() - s.t0);
        const quick = dist / elapsed > 0.55;
        optsRef.current.onEnd?.({
          dx,
          dy,
          vx: s.vx,
          vy: s.vy,
          dragging: false,
          quick,
          cancelled: ev.type === "pointercancel",
        });
      };

      window.addEventListener("pointermove", mv);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      unhookRef.current = () => {
        window.removeEventListener("pointermove", mv);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        unhookRef.current = () => {};
      };
    },
    [disabled, rubberLimit]
  );

  return { dragging, onPointerDown };
}
