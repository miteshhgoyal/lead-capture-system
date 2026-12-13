"use client";

import { ArrowRight, Check } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { ACCENT_TEXT, CARD, ProBandHeader, SECTION_Y } from "./_shared";

type OfferProps = SectionProps<"offer">;

export function Price({ content, className = "" }: { content: OfferProps["content"]; className?: string }) {
  return (
    <div className={className}>
      <div className="rt-h break-words text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{content.priceLabel}</div>
      <p className="mt-1.5 text-sm text-mute">{content.priceNote}</p>
    </div>
  );
}

export function Claim({ label, className = "" }: { label: string; className?: string }) {
  return (
    <CtaButton className={`min-h-[48px] px-6 text-sm ${className}`.trim()}>
      {label} <ArrowRight className="size-4" aria-hidden="true" />
    </CtaButton>
  );
}

export function Tick() {
  return <Check className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2.5} aria-hidden="true" />;
}

export function Rows({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`divide-y divide-hairline ${className}`.trim()}>
      {items.map((item) => (
        <li key={item} className="flex gap-3 py-3.5 text-sm text-ink">
          <Tick />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** 1. Checklist beside a price card. */
export function OfferPro1({ content }: OfferProps) {
  return (
    <Section id="offer" className={`rt-tint ${SECTION_Y}`}>
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <Rows items={content.items} className="border-y border-hairline lg:col-span-7" />
          <div className={`${CARD} space-y-6 p-7 lg:col-span-5`}>
            <Price content={content} />
            <Claim label={content.ctaLabel} className="w-full" />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Single centred pass. */
export function OfferPro2({ content }: OfferProps) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className={`${CARD} mx-auto mt-10 max-w-lg overflow-hidden`}>
          <Price content={content} className="border-b border-dashed border-hairline-strong p-7 text-center" />
          <div className="p-7 pt-3">
            <Rows items={content.items} />
            <Claim label={content.ctaLabel} className="mt-5 w-full" />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Learning alone compared with joining the session. */
export function OfferPro3({ content, ctx }: OfferProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  return (
    <Section id="offer" className={`rt-tint ${SECTION_Y}`}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[var(--radius-2xl,1rem)] border border-dashed border-hairline-strong p-7">
            <h3 className="rt-h text-base font-semibold text-mute">{bundle.courseCompare.rightTitle}</h3>
            <ul className="mt-5 space-y-3">
              {bundle.courseCompare.rightPoints.map((point) => (
                <li key={point} className="flex gap-3 text-sm text-mute">
                  <span className="mt-2.5 h-px w-3.5 shrink-0 bg-mute" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className={`${CARD} flex flex-col gap-6 p-7`}>
            <h3 className="rt-h text-base font-semibold text-ink">{bundle.courseCompare.leftTitle}</h3>
            <ul className="space-y-3">
              {content.items.map((item) => (
                <li key={item} className="flex gap-3 text-sm text-ink">
                  <Tick />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5">
              <Price content={content} />
              <Claim label={content.ctaLabel} />
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Two-part lattice: price and action, then what is included. */
export function OfferPro4({ content, ctx }: OfferProps) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="pro-lattice mt-10 grid-cols-1 lg:grid-cols-12">
          <div className="pro-lattice-cell flex flex-col justify-between gap-10 p-7 sm:p-8 lg:col-span-5">
            <Price content={content} />
            <div className="space-y-4">
              <p className="text-xs text-mute">Hosted live by {ctx.mentorName}</p>
              <Claim label={content.ctaLabel} className="w-full" />
            </div>
          </div>
          <ol className="pro-lattice-cell divide-y divide-hairline px-7 py-3 sm:px-8 lg:col-span-7">
            {content.items.map((item, i) => (
              <li key={item} className="flex items-baseline gap-4 py-4 text-sm text-ink">
                <span className="w-5 shrink-0 text-xs font-medium tabular-nums" style={ACCENT_TEXT}>
                  0{i + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/** 5. Horizontal summary: list in two columns over a price bar. */
export function OfferPro5({ content }: OfferProps) {
  return (
    <Section id="offer" className={`rt-tint ${SECTION_Y}`}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className={`${CARD} mt-10 overflow-hidden`}>
          <ul className="grid grid-cols-1 gap-x-10 gap-y-5 p-7 sm:grid-cols-2 sm:p-9">
            {content.items.map((item) => (
              <li key={item} className="flex gap-3 text-sm text-ink">
                <Tick />
                {item}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-5 border-t border-hairline bg-bg-alt/60 p-7 sm:flex-row sm:items-center sm:justify-between sm:px-9">
            <Price content={content} />
            <Claim label={content.ctaLabel} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
