"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { CARD, ProBandHeader, SECTION_Y } from "./_shared";

type FaqProps = SectionProps<"faq">;
type Qa = { q: string; a: string };

/** Accessible single-open accordion; `boxed` gives each question its own card. */
export function Accordion({ items, boxed = false }: { items: Qa[]; boxed?: boolean }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={boxed ? "space-y-3" : "border-t border-hairline"}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} data-open={isOpen ? "true" : "false"} className={boxed ? CARD : "border-b border-hairline"}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
              className={`flex min-h-[56px] w-full items-center justify-between gap-5 py-4 text-left text-sm font-semibold text-ink sm:text-base ${boxed ? "px-5" : ""}`}
            >
              <span>{item.q}</span>
              <span className="pro-faq-cross shrink-0 text-mute" aria-hidden="true" />
            </button>
            {isOpen ? <p className={`pb-5 text-sm leading-relaxed text-mute ${boxed ? "px-5" : "pro-measure"}`}>{item.a}</p> : null}
          </div>
        );
      })}
    </div>
  );
}

/** 1. Sticky heading with boxed accordion. */
export function FaqPro1({ content, ctx }: FaqProps) {
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container size="lg">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" className="lg:sticky lg:top-24" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <div className="lg:col-span-7">
            <Accordion items={content.items ?? ctx.faqs} boxed />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Open two-column answers. */
export function FaqPro2({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {items.map((item) => (
            <div key={item.q} className="border-t border-hairline py-6">
              <h3 className="rt-h text-base font-semibold tracking-tight text-ink">{item.q}</h3>
              <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. Accordion with a "still have a question" card. */
export function FaqPro3({ content, ctx }: FaqProps) {
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <div className={`${CARD} max-w-md p-6`}>
              <h3 className="rt-h text-base font-semibold text-ink">Still have a question?</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{ctx.archetype === "webinar" ? "Join the room and ask" : "Register and ask"} {ctx.mentorName} directly{ctx.archetype === "webinar" ? "." : " in the live Q&A."}</p>
              <CtaButton className="mt-4 min-h-[44px] px-5 text-sm">
                {ctx.archetype === "webinar" ? "Join the room" : "Save my seat"} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>
          <div className="lg:col-span-7">
            <Accordion items={content.items ?? ctx.faqs} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Centred hairline accordion. */
export function FaqPro4({ content, ctx }: FaqProps) {
  return (
    <Section id="faq" className={`rt-tint ${SECTION_Y}`}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mx-auto mt-10 max-w-2xl">
          <Accordion items={content.items ?? ctx.faqs} />
        </div>
      </Container>
    </Section>
  );
}

/** 5. Question and answer in aligned columns. */
export function FaqPro5({ content, ctx }: FaqProps) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <dl className="mt-10 border-t border-ink/30">
          {items.map((item) => (
            <div key={item.q} className="grid grid-cols-1 gap-2 border-b border-hairline py-6 md:grid-cols-12 md:gap-8">
              <dt className="rt-h text-base font-semibold tracking-tight text-ink md:col-span-5">{item.q}</dt>
              <dd className="text-sm leading-relaxed text-mute md:col-span-7">{item.a}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}
