"use client";

import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container } from "../../sections/ui";

type FooterProps = SectionProps<"footer">;

/** Clean editorial footer with partner social links & domain-appropriate disclaimer. */
export function FooterPro1({ content, ctx }: FooterProps) {
  const socials = [
    { label: "YouTube", href: ctx.socialLinks?.youtube },
    { label: "Instagram", href: ctx.socialLinks?.instagram },
    { label: "X", href: ctx.socialLinks?.twitter },
    { label: "Website", href: ctx.socialLinks?.website },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  return (
    <footer className="border-t border-hairline bg-card/60 py-12">
      <Container>
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <BrandLogo ctx={ctx} className="h-8" />
            <p className="pro-measure mt-2 text-xs leading-relaxed text-mute">{content.tagline}</p>
          </div>
          {socials.length > 0 ? (
            <div className="pro-mono flex flex-wrap gap-4 text-[11px] font-medium uppercase tracking-wider text-ink">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="transition hover:text-accent">
                  {s.label} ↗
                </a>
              ))}
            </div>
          ) : null}
        </div>
        <p className="mt-8 border-t border-hairline pt-6 text-[11px] leading-relaxed text-mute">
          {ctx.disclaimer}
        </p>
      </Container>
    </footer>
  );
}

/** Centred footer: brand, tagline, disclaimer. */
export function FooterPro2({ content, ctx }: FooterProps) {
  return (
    <footer className="border-t border-hairline bg-bg py-12">
      <Container size="md" className="flex flex-col items-center text-center">
        <BrandLogo ctx={ctx} className="h-8" />
        <p className="mt-2 text-sm text-mute">{content.tagline}</p>
        <p className="mt-8 border-t border-hairline pt-6 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
      </Container>
    </footer>
  );
}

/** Two-column footer: brand left, disclaimer right. */
export function FooterPro3({ content, ctx }: FooterProps) {
  return (
    <footer className="border-t border-hairline bg-bg-alt/60 py-12">
      <Container>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <BrandLogo ctx={ctx} className="h-8" />
            <p className="mt-2 text-sm text-mute">{content.tagline}</p>
          </div>
          <p className="text-xs leading-relaxed text-mute md:col-span-8">{ctx.disclaimer}</p>
        </div>
      </Container>
    </footer>
  );
}
