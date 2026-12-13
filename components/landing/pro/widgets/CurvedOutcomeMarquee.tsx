"use client";

import { useEffect, useId, useRef } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useInView } from "../hooks/useInView";

const PATHS = {
  wave: "M -120 64 Q 180 20 480 64 T 1080 64 T 1560 64",
  arch: "M -100 92 Q 600 12 1300 92",
  line: "M -120 56 L 1440 56",
  ring: "M 600 18 A 360 44 0 1 1 599 18",
} as const;

/**
 * Combined CurvedLoop + TextLoop: pure SVG <textPath> marquee supporting
 * shape (`wave|arch|line|ring`), `ribbon`, `cross`, `outline`, and `direction` axes.
 */
export function CurvedOutcomeMarquee({
  items = NEUTRAL_WIDGET_DEFAULTS.curvedItems,
  shape = "wave",
  ribbon = false,
  cross = false,
  outline = false,
  direction = "left",
  className = "",
}: {
  items?: readonly string[];
  shape?: "wave" | "arch" | "line" | "ring";
  ribbon?: boolean;
  cross?: boolean;
  outline?: boolean;
  direction?: "left" | "right";
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pathId = `pro-curve-${uid}`;
  const pathIdB = `pro-curve-b-${uid}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const textPathBRef = useRef<SVGTextPathElement>(null);
  const inView = useInView(hostRef);
  const reduced = usePrefersReducedMotion();

  const text = `${items.join("  ✦  ")}  ✦  `.repeat(3);

  useEffect(() => {
    if (reduced || !inView) return;
    const node = textPathRef.current;
    const nodeB = textPathBRef.current;
    if (!node) return;
    let offset = 0;
    let raf = 0;
    let last = 0;
    const dir = direction === "right" ? 1 : -1;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      offset = (offset + dir * dt * 2.4) % 50;
      node.setAttribute("startOffset", `${offset.toFixed(2)}%`);
      if (nodeB) nodeB.setAttribute("startOffset", `${(-offset).toFixed(2)}%`);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, inView, direction]);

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
    <div
      ref={hostRef}
      className={`w-full overflow-hidden py-2 ${ribbon ? "bg-bg-alt/80 border-y border-hairline" : ""} ${className}`.trim()}
    >
      <svg viewBox="0 0 1200 110" className="h-16 w-full sm:h-20" role="img" aria-label={items.join(", ")}>
        <defs>
          <path id={pathId} d={PATHS[shape] ?? PATHS.wave} fill="none" />
          {cross ? <path id={pathIdB} d="M -120 44 Q 260 96 620 44 T 1440 44" fill="none" /> : null}
        </defs>
        <text
          fill={outline ? "none" : "currentColor"}
          stroke={outline ? "currentColor" : "none"}
          strokeWidth={outline ? "1" : undefined}
          className="text-[22px] font-semibold tracking-[0.14em] text-mute"
        >
          <textPath ref={textPathRef} href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
        {cross ? (
          <text
            fill="currentColor"
            className="text-[16px] font-semibold tracking-[0.18em] text-faint opacity-55"
          >
            <textPath ref={textPathBRef} href={`#${pathIdB}`} startOffset="-15%">
              {text}
            </textPath>
          </text>
        ) : null}
      </svg>
    </div>
  );
}
