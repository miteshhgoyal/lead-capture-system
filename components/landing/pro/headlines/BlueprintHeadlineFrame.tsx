import type { ReactNode } from "react";

/**
 * Adapted from TechText: wraps real DOM <h1> in crisp CSS/SVG architectural
 * baseline, cap-height, and corner registration guides without trapping text in canvas.
 */
export function BlueprintHeadlineFrame({
  text,
  annotation = "LIVE SESSION · CAP-HEIGHT 1.08",
  className = "",
  children,
}: {
  text: string;
  annotation?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`relative border border-dashed border-hairline-strong px-4 py-4 sm:px-5 sm:py-5 ${className}`.trim()}>
      {/* Corner registration ticks */}
      <span aria-hidden="true" className="absolute -left-1 -top-1 size-2 border-l-2 border-t-2 border-accent" />
      <span aria-hidden="true" className="absolute -right-1 -top-1 size-2 border-r-2 border-t-2 border-accent" />
      <span aria-hidden="true" className="absolute -bottom-1 -left-1 size-2 border-b-2 border-l-2 border-accent" />
      <span aria-hidden="true" className="absolute -bottom-1 -right-1 size-2 border-b-2 border-r-2 border-accent" />

      <div className="pro-mono mb-2 flex items-center justify-between text-[10px] font-medium uppercase tracking-widest text-mute">
        <span>{annotation}</span>
        <span style={{ color: "var(--accent-text, var(--accent))" }}>[DOM::H1]</span>
      </div>

      <h1 className="rt-h relative text-3xl font-bold tracking-tight text-ink sm:text-5xl lg:text-[50px] lg:leading-[1.08]">
        {children ?? text}
      </h1>
    </div>
  );
}
