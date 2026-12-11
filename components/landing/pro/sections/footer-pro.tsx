"use client";

import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container } from "../../sections/ui";
import { CurvedOutcomeMarquee } from "../widgets/CurvedOutcomeMarquee";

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

/** Compact technical footer topped with CurvedOutcomeMarquee (or crisp static rule when another marquee exists). */
export function FooterPro2({ content, ctx }: FooterProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const curvedVar = resolveVariant<{
    shape: "wave" | "arch" | "line" | "ring";
    ribbon: boolean;
    cross: boolean;
    outline: boolean;
    direction: "left" | "right";
  }>("ambient_curved-marquee", ctx.variantConfig);

  return (
    <footer className="border-t border-hairline bg-bg py-10">
      {ctx.disableFooterMarquee ? (
        <Container className="pb-4">
          <div className="pro-mono flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4 text-[11px] uppercase tracking-[0.14em] text-mute">
            {bundle.curvedItems.slice(0, 4).map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </Container>
      ) : (
        <CurvedOutcomeMarquee
          items={bundle.curvedItems}
          shape={curvedVar.shape}
          ribbon={curvedVar.ribbon}
          cross={curvedVar.cross}
          outline={curvedVar.outline}
          direction={curvedVar.direction}
        />
      )}
      <Container className="mt-6">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
          <div className="pro-mono text-xs font-semibold uppercase tracking-wider text-ink">{ctx.brandName}</div>
          <div className="text-xs text-mute">{content.tagline}</div>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
      </Container>
    </footer>
  );
}
