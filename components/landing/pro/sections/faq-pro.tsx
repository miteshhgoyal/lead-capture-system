"use client";

import { useState } from "react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { HelpfulToggle } from "../proof/HelpfulToggle";
import { FlashcardReviewDeck } from "../widgets/FlashcardReviewDeck";
import { ProBandHeader } from "./_shared";

type FaqProps = SectionProps<"faq">;

/** 1. Interactive FAQ accordion with side progress indicator & HelpfulToggle. */
export function FaqPro1({ content, ctx }: FaqProps) {
  const helpfulVar = resolveVariant<{ effect: "Bloom" | "Firework"; color: "accent" | "ink" }>(
    "proof_helpful",
    ctx.variantConfig
  );
  const items = content.items ?? ctx.faqs;
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <Section id="faq" className="border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
              <div className="mt-6 hidden items-center gap-2 text-xs text-mute lg:flex">
                <span className="pro-mono font-bold text-ink">
                  {String(Math.max(0, openIdx) + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                </span>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-hairline">
                  <span
                    className="block h-full bg-accent transition-all duration-300"
                    style={{ width: `${items.length > 0 ? ((Math.max(0, openIdx) + 1) / items.length) * 100 : 100}%` }}
                  />
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {items.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  data-open={isOpen ? "true" : "false"}
                  className="overflow-hidden rounded-[var(--radius-xl,0.75rem)] border border-hairline-strong bg-card"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink sm:text-base"
                  >
                    <span>{item.q}</span>
                    <span className="pro-faq-cross text-mute" aria-hidden="true" />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-hairline px-5 py-4 text-sm leading-relaxed text-mute">
                      <p className="pro-measure">{item.a}</p>
                      <div className="mt-3">
                        <HelpfulToggle
                          label="Clear answer"
                          activeLabel="Marked clear ✓"
                          effect={helpfulVar.effect}
                          color={helpfulVar.color}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Two-column quiet editorial Q&A lattice. */
export function FaqPro2({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="pro-lattice mt-12 grid-cols-1 md:grid-cols-2">
          {items.map((item, i) => (
            <div key={item.q} className="pro-lattice-cell p-6 sm:p-7">
              <span className="pro-mono text-[10px] font-bold text-mute">Q0{i + 1}</span>
              <h3 className="rt-h mt-2 text-base font-bold tracking-tight text-ink sm:text-lg">{item.q}</h3>
              <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. FAQ split paired with interactive FlashcardReviewDeck. */
export function FaqPro3({ content, ctx }: FaqProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const deckVar = resolveVariant<{ cardStyle: "bordered" | "inverted"; indicator: "dots" | "fraction" }>(
    "widget_flashcards",
    ctx.variantConfig
  );
  const items = content.items ?? ctx.faqs;

  return (
    <Section id="faq" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <FlashcardReviewDeck
              cards={bundle.flashcards}
              cardStyle={deckVar.cardStyle}
              indicator={deckVar.indicator}
            />
          </div>
          <div className="space-y-3 lg:col-span-7">
            {items.map((item) => (
              <div key={item.q} className="rounded-[var(--radius-xl,0.75rem)] border border-hairline-strong bg-card p-5">
                <h3 className="rt-h text-base font-bold text-ink">{item.q}</h3>
                <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Minimal Hairline-Only Studio FAQ Accordion. */
export function FaqPro4({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <Section id="faq" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>

          <div className="border-t border-hairline lg:col-span-7">
            {items.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} data-open={isOpen ? "true" : "false"} className="border-b border-hairline">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="group flex min-h-[60px] w-full items-center justify-between gap-6 py-5 text-left"
                  >
                    <span className="rt-h text-base font-semibold tracking-tight text-ink transition-colors group-hover:text-accent sm:text-lg">
                      {item.q}
                    </span>
                    <span className="pro-faq-cross text-ink transition-colors group-hover:text-accent" aria-hidden="true" />
                  </button>
                  {isOpen ? (
                    <p className="pro-measure pb-6 text-sm leading-relaxed text-mute sm:text-base">{item.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </Section>
  );
}
