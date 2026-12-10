"use client";

import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container } from "../../sections/ui";
import { CurvedOutcomeMarquee } from "../widgets/CurvedOutcomeMarquee";

type FooterProps = SectionProps<"footer">;

/** Clean editorial footer with partner social links & educational disclaimer. */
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
            <p className="mt-2 max-w-md text-xs text-mute">{content.tagline}</p>
          </div>
          {socials.length > 0 ? (
            <div className="flex flex-wrap gap-3 text-xs font-medium text-ink">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {s.label}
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

/** Compact technical footer topped with CurvedOutcomeMarquee. */
export function FooterPro2({ content, ctx }: FooterProps) {
  return (
    <footer className="border-t border-hairline bg-bg py-10">
      <CurvedOutcomeMarquee />
      <Container className="mt-6">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
          <div className="text-xs font-semibold text-ink">{ctx.brandName}</div>
          <div className="text-xs text-mute">{content.tagline}</div>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
      </Container>
    </footer>
  );
}
