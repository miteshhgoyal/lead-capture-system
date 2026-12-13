import { useId } from "react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

/**
 * Adapted from CircularText: pure CSS/SVG rotating circular seal
 * with hover pause/speed controls and automatic prefers-reduced-motion stop.
 */
export function RotatingClassSeal({
  text = NEUTRAL_WIDGET_DEFAULTS.sealRingText,
  centerLabel = NEUTRAL_WIDGET_DEFAULTS.sealCenterLabel,
  ring = "thin",
  fill = "accent",
  direction = "cw",
  hover = "pause",
  size = 96,
  className = "",
}: {
  text?: string;
  centerLabel?: string;
  ring?: "thin" | "double" | "dashed";
  fill?: "accent" | "ink" | "outline";
  direction?: "cw" | "ccw";
  hover?: "pause" | "speedUp" | "slowDown";
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pathId = `pro-seal-${uid}`;

  const centerStyle =
    fill === "ink"
      ? { backgroundColor: "var(--ink)", color: "var(--bg)" }
      : fill === "outline"
        ? { backgroundColor: "transparent", color: "var(--ink)", border: "1px solid var(--hairline-strong)" }
        : { backgroundColor: "var(--accent)", color: "var(--accent-ink)" };

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-label={text.trim()}
    >
      <svg
        viewBox="0 0 120 120"
        className="pro-seal-spin size-full"
        data-dir={direction}
        data-hover={hover}
        aria-hidden="true"
      >
        <defs>
          <path id={pathId} d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth={ring === "double" ? "1.5" : "1"}
          strokeDasharray={ring === "dashed" ? "4 4" : undefined}
        />
        {ring === "double" ? (
          <circle cx="60" cy="60" r="32" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
        ) : null}
        <text fill="currentColor" className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-ink">
          <textPath href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
      </svg>
      <span
        className="absolute flex size-9 items-center justify-center rounded-full text-[10px] font-semibold tracking-wider"
        style={centerStyle}
      >
        {centerLabel}
      </span>
    </div>
  );
}
