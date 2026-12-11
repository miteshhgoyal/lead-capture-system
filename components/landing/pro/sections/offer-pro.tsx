"use client";

import { ArrowRight, Check } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { DeliverablesStack } from "../proof/DeliverablesStack";
import { WorkshopTicketPass } from "../visuals/WorkshopTicketPass";
import { BeforeAfterFrameworkReveal } from "../widgets/BeforeAfterFrameworkReveal";
import { CourseCompareSwap } from "../widgets/CourseCompareSwap";
import { ProBandHeader } from "./_shared";

type OfferProps = SectionProps<"offer">;

/** 1. CourseCompareSwap paired with static DeliverablesStack. */
export function OfferPro1({ content, ctx }: OfferProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const compareVar = resolveVariant<{
    layout: "stacked" | "side-by-side";
    highlightStyle: "accent-border" | "solid-contrast";
  }>("widget_course-compare", ctx.variantConfig);
  const stackVar = resolveVariant<{ peek: "compact" | "spread"; gap: "tight" | "airy" }>(
    "proof_deliverables-stack",
    ctx.variantConfig
  );

  return (
    <Section id="offer" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <CourseCompareSwap
              freeLabel={bundle.courseCompare.leftTitle}
              paidLabel={bundle.courseCompare.rightTitle}
              leftBadge={bundle.courseCompare.leftBadge}
              leftCost={content.priceLabel || bundle.courseCompare.leftCost}
              leftPoints={content.items.slice(0, 3)}
              rightBadge={bundle.courseCompare.rightBadge}
              rightCost={bundle.courseCompare.rightCost}
              rightPoints={bundle.courseCompare.rightPoints}
              layout={compareVar.layout}
              highlightStyle={compareVar.highlightStyle}
            />
          </div>
          <div className="space-y-6 lg:col-span-6">
            <DeliverablesStack
              items={bundle.deliverables.items}
              badgeText={bundle.deliverables.badge}
              peek={stackVar.peek}
              gap={stackVar.gap}
            />
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5">
              <div>
                <div className="rt-h text-2xl font-extrabold tracking-tight text-ink">{content.priceLabel}</div>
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

/** 2. Editorial perforated pass + full checklist. */
export function OfferPro2({ content, ctx }: OfferProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const ticketVar = resolveVariant<{ notch: "perforated" | "ruled"; specDensity: "3-col" | "minimal" }>(
    "visual_ticket-pass",
    ctx.variantConfig
  );

  return (
    <Section id="offer" className="border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-4">
              <div className="rt-h text-3xl font-extrabold tracking-tight text-ink">{content.priceLabel}</div>
              <div className="pro-mono text-[11px] font-medium uppercase tracking-wider text-mute">{content.priceNote}</div>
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
              headerLabel={bundle.ticketHeader}
              subtitlePrefix={bundle.ticketSubtitlePrefix}
              specs={bundle.ticketSpecs}
              notch={ticketVar.notch}
              specDensity={ticketVar.specDensity}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Before/After interactive curtain slider + DeliverablesStack + CTA. */
export function OfferPro3({ content, ctx }: OfferProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const baVar = resolveVariant<{ initialSplit: number; handleStyle: "pill" | "line" }>(
    "widget_before-after",
    ctx.variantConfig
  );
  const stackVar = resolveVariant<{ peek: "compact" | "spread"; gap: "tight" | "airy" }>(
    "proof_deliverables-stack",
    ctx.variantConfig
  );

  return (
    <Section id="offer" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <BeforeAfterFrameworkReveal
              headerLabel={bundle.beforeAfter.header}
              beforeLabel={bundle.beforeAfter.beforeLabel}
              afterLabel={bundle.beforeAfter.afterLabel}
              beforeTitle={bundle.beforeAfter.beforeTitle}
              beforePoints={bundle.beforeAfter.beforePoints}
              afterTitle={bundle.beforeAfter.afterTitle}
              afterPoints={content.items.slice(0, 3)}
              initialSplit={baVar.initialSplit}
              handleStyle={baVar.handleStyle}
            />
          </div>
          <div className="space-y-5 lg:col-span-5">
            <DeliverablesStack
              items={bundle.deliverables.items}
              badgeText={bundle.deliverables.badge}
              peek={stackVar.peek}
              gap={stackVar.gap}
            />
            <div className="rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-5">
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

/** 4. Perforated Summary Lattice + Ruled Included Checklist. */
export function OfferPro4({ content, ctx }: OfferProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);

  return (
    <Section id="offer" className="border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />

        <div className="pro-lattice mt-12 grid-cols-1 lg:grid-cols-12">
          <div className="pro-lattice-cell flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <span
                className="pro-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-text, var(--accent))" }}
              >
                {bundle.ticketHeader}
              </span>
              <div className="rt-h mt-4 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                {content.priceLabel}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-mute sm:text-sm">{content.priceNote}</p>
            </div>

            <div className="mt-8 border-t border-dashed border-hairline-strong pt-6">
              <div className="pro-mono mb-3 text-[10px] uppercase tracking-wider text-mute">
                {bundle.ticketSubtitlePrefix} {ctx.mentorName.toUpperCase()}
              </div>
              <CtaButton className="min-h-[48px] w-full px-6 py-3 text-sm sm:text-base">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>

          <div className="pro-lattice-cell p-6 sm:p-8 lg:col-span-7">
            <span className="pro-mono text-[10px] font-bold uppercase tracking-[0.14em] text-mute">
              {bundle.deliverables.badge}
            </span>
            <ul className="mt-4 divide-y divide-hairline border-t border-hairline">
              {content.items.map((item, idx) => (
                <li key={item} className="flex items-center gap-4 py-3.5 text-sm text-ink">
                  <span className="pro-mono text-xs font-bold text-mute">0{idx + 1}</span>
                  <span className="flex-1 font-medium">{item}</span>
                  <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </Section>
  );
}
