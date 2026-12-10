"use client";

import { ArrowRight, Check } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section, SectionHeader } from "../../sections/ui";
import { DeliverablesStack } from "../proof/DeliverablesStack";
import { WorkshopTicketPass } from "../visuals/WorkshopTicketPass";
import { BeforeAfterFrameworkReveal } from "../widgets/BeforeAfterFrameworkReveal";
import { CourseCompareSwap } from "../widgets/CourseCompareSwap";

type OfferProps = SectionProps<"offer">;

/** CourseCompareSwap paired with static DeliverablesStack. */
export function OfferPro1({ content }: OfferProps) {
  return (
    <Section id="offer" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <CourseCompareSwap />
          </div>
          <div className="space-y-6 lg:col-span-6">
            <DeliverablesStack />
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5">
              <div>
                <div className="text-2xl font-extrabold text-ink">{content.priceLabel}</div>
                <div className="text-xs text-mute">{content.priceNote}</div>
              </div>
              <CtaButton className="min-h-[48px] px-6 py-3 text-sm">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Editorial perforated pass + full checklist. */
export function OfferPro2({ content, ctx }: OfferProps) {
  return (
    <Section id="offer" className="py-16 lg:py-24">
      <Container size="lg">
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-4">
              <div className="text-3xl font-extrabold text-ink">{content.priceLabel}</div>
              <div className="text-xs font-medium text-mute">{content.priceNote}</div>
            </div>
            <ul className="mt-6 space-y-3">
              {content.items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <CtaButton className="mt-8 min-h-[48px] w-full px-6 py-3 text-base">
              {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
            </CtaButton>
          </div>
          <div className="lg:col-span-5">
            <WorkshopTicketPass
              brandName={ctx.brandName}
              mentorName={ctx.mentorName}
              highlights={content.items.slice(0, 3)}
              ctaLabel={content.priceLabel}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Before/After methodology slider + DeliverablesStack + Free Pass CTA. */
export function OfferPro3({ content }: OfferProps) {
  return (
    <Section id="offer" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <BeforeAfterFrameworkReveal />
          </div>
          <div className="space-y-5 lg:col-span-5">
            <DeliverablesStack />
            <div className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5">
              <div className="rt-h text-xl font-extrabold text-ink">{content.priceLabel}</div>
              <p className="mt-1 text-xs text-mute">{content.priceNote}</p>
              <CtaButton className="mt-4 min-h-[48px] w-full px-6 py-3 text-sm">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
