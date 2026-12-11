"use client";

import { useEffect, useRef, useState } from "react";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Frame-rate-independent damped spring (dt in 60Hz frames, decay raised to dt)
 * that parks its requestAnimationFrame loop immediately once settled.
 */
export function useParkedSpring(
  target: number,
  { stiffness = 0.16, decay = 0.72, instant = false }: { stiffness?: number; decay?: number; instant?: boolean } = {}
): number {
  const [value, setValue] = useState(target);
  const cur = useRef(target);
  const vel = useRef(0);

  useEffect(() => {
    if (instant) {
      cur.current = target;
      vel.current = 0;
      setValue(target);
      return;
    }
    let raf = 0;
    let prev = 0;

    const tick = (t: number) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      vel.current += (target - cur.current) * stiffness * dt;
      vel.current *= Math.pow(decay, dt);
      cur.current += vel.current * dt;

      if (Math.abs(target - cur.current) < 0.02 && Math.abs(vel.current) < 0.02) {
        cur.current = target;
        vel.current = 0;
        setValue(target);
        raf = 0;
        return;
      }
      setValue(cur.current);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [target, stiffness, decay, instant]);

  return value;
}
