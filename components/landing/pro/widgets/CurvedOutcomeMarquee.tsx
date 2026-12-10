"use client";

import { useEffect, useId, useRef } from "react";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useInView } from "../hooks/useInView";

/**
 * Combined CurvedLoop + TextLoop: pure SVG <textPath> wave marquee of learning outcomes
 * with zero GSAP dependency. Parks rAF off-screen and renders a static strip under reduced motion.
 */
export function CurvedOutcomeMarquee({
  items = ["PRICE ACTION", "RISK CONTROL", "LIVE CHARTS", "OPEN Q&A", "NO INDICATORS"],
  className = "",
}: {
  items?: readonly string[];
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pathId = `pro-curve-${uid}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const inView = useInView(hostRef);
  const reduced = usePrefersReducedMotion();

  const text = `${items.join("  ✦  ")}  ✦  `.repeat(3);

  useEffect(() => {
    if (reduced || !inView) return;
    const node = textPathRef.current;
    if (!node) return;
    let offset = 0;
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      offset = (offset - dt * 2.4) % 50;
      node.setAttribute("startOffset", `${offset.toFixed(2)}%`);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, inView]);

  if (reduced) {
    return (
      <div className={`flex flex-wrap items-center justify-center gap-2 py-4 ${className}`.trim()}>
        {items.map((item) => (
          <span key={item} className="rounded-full border border-hairline bg-card px-3 py-1 text-xs font-semibold text-mute">
            {item}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div ref={hostRef} className={`w-full overflow-hidden py-2 ${className}`.trim()}>
      <svg viewBox="0 0 1200 110" className="h-16 w-full sm:h-20" role="img" aria-label={items.join(", ")}>
        <defs>
          <path id={pathId} d="M -120 64 Q 180 20 480 64 T 1080 64 T 1560 64" fill="none" />
        </defs>
        <text fill="currentColor" className="text-[22px] font-bold tracking-[0.14em] text-mute">
          <textPath ref={textPathRef} href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
