"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, Section, SectionHeader } from "../../sections/ui";
import { HelpfulToggle } from "../proof/HelpfulToggle";
import { FlashcardReviewDeck } from "../widgets/FlashcardReviewDeck";

type FaqProps = SectionProps<"faq">;

/** Interactive FAQ accordion with side progress indicator & HelpfulToggle. */
export function FaqPro1({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <Section id="faq" className="py-16 lg:py-24">
      <Container size="lg">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
              <div className="mt-6 hidden items-center gap-2 text-xs text-mute lg:flex">
                <span className="pro-mono font-bold text-ink">
                  {String(openIdx + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                </span>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-hairline">
                  <span
                    className="block h-full bg-accent transition-all duration-300"
                    style={{ width: `${items.length > 0 ? ((openIdx + 1) / items.length) * 100 : 100}%` }}
                  />
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {items.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="overflow-hidden rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-mute transition-transform duration-200 ${isOpen ? "rotate-180 text-accent" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-hairline px-5 py-4 text-sm leading-relaxed text-mute">
                      <p>{item.a}</p>
                      <div className="mt-3">
                        <HelpfulToggle label="Clear answer" activeLabel="Marked clear ✓" />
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

/** Two-column quiet editorial Q&A (zero accordion clicks needed). */
export function FaqPro2({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {items.map((item) => (
            <div key={item.q} className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-6">
              <h3 className="rt-h text-base font-bold text-ink">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** FAQ split paired with interactive FlashcardReviewDeck ("Common Pitfall vs Rule"). */
export function FaqPro3({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <FlashcardReviewDeck />
          </div>
          <div className="space-y-3 lg:col-span-7">
            {items.map((item) => (
              <div key={item.q} className="rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card p-5">
                <h3 className="rt-h text-base font-bold text-ink">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
