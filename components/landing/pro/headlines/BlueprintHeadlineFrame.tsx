import type { ReactNode } from "react";

/**
 * Adapted from TechText: wraps real DOM <h1> in crisp CSS architectural
 * baseline, cap-height, and corner registration guides without trapping text in canvas.
 */
export function BlueprintHeadlineFrame({
  text,
  annotation = "SYSTEM SPECIFICATION",
  intro = "none",
  lineStyle = "dashed",
  align = "left",
  guides = true,
  className = "",
  children,
}: {
  text: string;
  annotation?: string;
  intro?: "none" | "type" | "metrics";
  lineStyle?: "dashed" | "solid";
  align?: "left" | "center";
  guides?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const borderStyle = lineStyle === "solid" ? "border-solid" : "border-dashed";
  const textAlign = align === "center" ? "text-center" : "text-left";
  const metaRight =
    intro === "metrics" ? "SCALE · FLUID" : intro === "type" ? "EDITION · LIVE" : "";

  return (
    <div
      className={`relative border ${borderStyle} border-hairline-strong px-4 py-4 sm:px-6 sm:py-5 ${textAlign} ${className}`.trim()}
    >
      {guides ? (
        <>
          <span aria-hidden="true" className="absolute -left-1 -top-1 size-2 border-l-2 border-t-2 border-accent" />
          <span aria-hidden="true" className="absolute -right-1 -top-1 size-2 border-r-2 border-t-2 border-accent" />
          <span aria-hidden="true" className="absolute -bottom-1 -left-1 size-2 border-b-2 border-l-2 border-accent" />
          <span aria-hidden="true" className="absolute -bottom-1 -right-1 size-2 border-b-2 border-r-2 border-accent" />
        </>
      ) : null}

      {annotation || metaRight ? (
        <div
          className={`pro-mono mb-2.5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-widest text-mute ${
            align === "center" ? "justify-center" : "justify-between"
          }`}
        >
          {annotation ? <span>{annotation}</span> : null}
          {metaRight ? (
            <span style={{ color: "var(--accent-text, var(--accent))" }}>{metaRight}</span>
          ) : null}
        </div>
      ) : null}

      <h1 className="rt-h pro-hero-display relative font-semibold text-ink">
        {children ?? text}
      </h1>
    </div>
  );
}
