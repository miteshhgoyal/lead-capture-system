import { useId } from "react";

/**
 * Adapted from CircularText: pure CSS/SVG rotating circular seal ("FREE LIVE CLASS • LIVE Q&A • ")
 * with hover pause and automatic prefers-reduced-motion stop.
 */
export function RotatingClassSeal({
  text = "FREE LIVE CLASS • LIVE Q&A • ",
  centerLabel = "FREE",
  size = 96,
  className = "",
}: {
  text?: string;
  centerLabel?: string;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pathId = `pro-seal-${uid}`;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-label={text.trim()}
    >
      <svg viewBox="0 0 120 120" className="pro-seal-spin size-full" aria-hidden="true">
        <defs>
          <path id={pathId} d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
        </defs>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
        <text
          fill="currentColor"
          className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-ink"
        >
          <textPath href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
      </svg>
      <span
        className="absolute flex size-9 items-center justify-center rounded-full text-[10px] font-extrabold tracking-wider"
        style={{ backgroundColor: "var(--accent)", color: "var(--accent-ink)" }}
      >
        {centerLabel}
      </span>
    </div>
  );
}
