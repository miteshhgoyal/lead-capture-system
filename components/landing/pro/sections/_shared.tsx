"use client";

import { Reveal } from "../../motion/Reveal";
import { initials } from "../../sections/ui";
import type { PageContext, SectionProps } from "../../sections/types";

/** Shared class names so every Pro band uses one card, rule and accent language. */
export const CARD = "rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card";
export const ACCENT_TEXT = { color: "var(--accent-text, var(--accent))" } as const;
export const SECTION_Y = "border-t border-hairline py-16 lg:py-20";

/** Small accent label with a short rule. */
export function Kicker({ children, center = false }: { children: React.ReactNode; center?: boolean }) {
  return (
    <Reveal className={`flex items-center gap-2.5 ${center ? "justify-center" : ""}`}>
      <span className="h-px w-6 bg-accent" aria-hidden="true" />
      <span className="text-xs font-semibold uppercase tracking-[0.14em]" style={ACCENT_TEXT}>
        {children}
      </span>
    </Reveal>
  );
}

/** Section heading: quiet label, balanced title, short supporting line. */
export function ProBandHeader({
  eyebrow,
  title,
  subtitle,
  align = "split",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "split" | "center" | "left";
  className?: string;
}) {
  const h2 = "rt-h text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem]";
  const sub = "text-sm leading-relaxed text-mute sm:text-base";

  if (align === "split") {
    return (
      <div className={className}>
        {eyebrow ? <Kicker>{eyebrow}</Kicker> : null}
        <div className="mt-4 grid grid-cols-1 items-end gap-3 lg:grid-cols-12 lg:gap-10">
          <h2 className={`${h2} lg:col-span-7`}>{title}</h2>
          {subtitle ? <p className={`${sub} pro-measure lg:col-span-5 lg:justify-self-end`}>{subtitle}</p> : null}
        </div>
      </div>
    );
  }

  const center = align === "center";
  return (
    <div className={`${center ? "mx-auto max-w-2xl text-center" : "max-w-xl"} ${className}`.trim()}>
      {eyebrow ? <Kicker center={center}>{eyebrow}</Kicker> : null}
      <h2 className={`${h2} mt-4`}>{title}</h2>
      {subtitle ? <p className={`${sub} mt-3 ${center ? "mx-auto max-w-xl" : "pro-measure"}`}>{subtitle}</p> : null}
    </div>
  );
}

/** Initials disc used wherever a person is shown without a photo. */
export function Monogram({ name, className = "size-11 text-sm" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-accent/10 font-semibold text-ink ${className}`}
    >
      {initials(name)}
    </span>
  );
}

export function SocialRow({ socialLinks, center = false }: { socialLinks?: PageContext["socialLinks"]; center?: boolean }) {
  const links = [
    { label: "YouTube", href: socialLinks?.youtube },
    { label: "Instagram", href: socialLinks?.instagram },
    { label: "X", href: socialLinks?.twitter },
    { label: "Website", href: socialLinks?.website },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));

  if (links.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${center ? "justify-center" : ""}`}>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center rounded-full border border-hairline px-3.5 text-xs font-medium text-ink transition hover:border-accent"
        >
          {l.label}
        </a>
      ))}
    </div>
  );
}

export type StatEntry = SectionProps<"stats">["content"]["items"][number];
export function statText(item: StatEntry): string {
  return item.text ?? `${item.end ?? ""}${item.suffix ?? ""}`;
}
