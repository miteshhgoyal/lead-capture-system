"use client";

import { Reveal } from "../../motion/Reveal";

/**
 * Editorial band header. Numbered indices (`01`, `02`, ...) render ONLY when `showIndex` is
 * true (explicit sequential steps / agenda sections), keeping other bands visually clean.
 */
export function ProBandHeader({
  index,
  showIndex = false,
  eyebrow,
  title,
  subtitle,
  align = "split",
  className = "",
}: {
  index?: string;
  showIndex?: boolean;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "split" | "center" | "left";
  className?: string;
}) {
  const num = showIndex ? index : undefined;

  if (align === "center") {
    return (
      <div className={`mx-auto max-w-3xl text-center ${className}`.trim()}>
        {eyebrow ? (
          <Reveal className="pro-mono inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
            {num ? <span style={{ color: "var(--accent-text, var(--accent))" }}>{num}</span> : null}
            <span>{eyebrow}</span>
          </Reveal>
        ) : null}
        <h2 className="rt-h mt-3 text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl lg:text-[44px] lg:leading-[1.06]">
          {title}
        </h2>
        {subtitle ? <p className="pro-measure mx-auto mt-3 text-sm leading-relaxed text-mute sm:text-base">{subtitle}</p> : null}
      </div>
    );
  }

  return (
    <div className={className}>
      {eyebrow ? (
        <div className="pro-mono mb-5 flex items-center gap-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
          {num ? (
            <span className="font-bold" style={{ color: "var(--accent-text, var(--accent))" }}>
              {num}
            </span>
          ) : null}
          <span>{eyebrow}</span>
          <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
        </div>
      ) : null}

      {align === "left" ? (
        <div className="max-w-xl">
          <h2 className="rt-h text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl lg:leading-[1.06]">
            {title}
          </h2>
          {subtitle ? <p className="pro-measure mt-3 text-sm leading-relaxed text-mute sm:text-base">{subtitle}</p> : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-10">
          <h2 className="rt-h text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl lg:col-span-7 lg:text-[44px] lg:leading-[1.05]">
            {title}
          </h2>
          {subtitle ? (
            <p className="pro-measure text-sm leading-relaxed text-mute sm:text-base lg:col-span-5 lg:justify-self-end lg:max-w-md">
              {subtitle}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
