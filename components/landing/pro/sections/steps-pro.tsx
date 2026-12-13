"use client";

import { ArrowRight } from "lucide-react";
import { Reveal } from "../../motion/Reveal";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { ACCENT_TEXT, CARD, ProBandHeader, SECTION_Y } from "./_shared";

type StepsProps = SectionProps<"steps">;

const COLS = "grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]";

/** 1. Heading column beside stacked step cards. */
export function StepsPro1({ content }: StepsProps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" className="lg:sticky lg:top-24" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <ol className="space-y-3 lg:col-span-7">
            {content.items.map((item, i) => (
              <Reveal as="li" key={item.title} index={i} className={`${CARD} flex gap-5 p-6`}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-ink">
                  {i + 1}
                </span>
                <div>
                  <h3 className="rt-h text-base font-semibold tracking-tight text-ink sm:text-lg">{item.title}</h3>
                  <p className="pro-measure mt-1.5 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Horizontal timeline. */
export function StepsPro2({ content }: StepsProps) {
  return (
    <Section id="how" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="relative mt-12 grid grid-cols-1 gap-8 md:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
          {content.items.map((item, i) => (
            <li key={item.title} className="relative border-t border-hairline-strong pt-7">
              <span aria-hidden="true" className="absolute -top-[5px] left-0 size-2.5 rounded-full bg-accent" />
              <span className="text-xs font-semibold uppercase tracking-[0.12em]" style={ACCENT_TEXT}>
                Step {i + 1}
              </span>
              <h3 className="rt-h mt-2 text-lg font-semibold tracking-tight text-ink">{item.title}</h3>
              <p className="pro-measure mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 3. Centred vertical timeline. */
export function StepsPro3({ content }: StepsProps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mx-auto mt-12 max-w-2xl">
          {content.items.map((item, i) => (
            <Reveal as="li" key={item.title} index={i} className="relative flex gap-6 pb-10 last:pb-0">
              {i < content.items.length - 1 ? (
                <span aria-hidden="true" data-gsap-line className="absolute bottom-1 left-[19px] top-11 w-px bg-hairline-strong" />
              ) : null}
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-card text-sm font-semibold text-ink">
                {i + 1}
              </span>
              <div className="pt-1.5">
                <h3 className="rt-h text-lg font-semibold tracking-tight text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 4. Equal cards joined by arrows. */
export function StepsPro4({ content }: StepsProps) {
  return (
    <Section id="how" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className={`${COLS} mt-12`}>
          {content.items.map((item, i) => (
            <Reveal as="li" key={item.title} index={i} className={`${CARD} flex flex-col p-7`}>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-medium tabular-nums tracking-tight" style={ACCENT_TEXT}>
                  0{i + 1}
                </span>
                {i < content.items.length - 1 ? <ArrowRight className="size-4 text-mute" aria-hidden="true" /> : null}
              </div>
              <h3 className="rt-h mt-10 text-lg font-semibold tracking-tight text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </Reveal>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 5. Editorial table: number, title and description in aligned columns. */
export function StepsPro5({ content }: StepsProps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-10 border-t border-ink/30">
          {content.items.map((item, i) => (
            <li key={item.title} className="grid grid-cols-1 gap-2 border-b border-hairline py-7 sm:grid-cols-12 sm:gap-6">
              <span className="text-sm font-medium tabular-nums sm:col-span-1" style={ACCENT_TEXT}>
                0{i + 1}
              </span>
              <h3 className="rt-h text-lg font-semibold tracking-tight text-ink sm:col-span-4">{item.title}</h3>
              <p className="text-sm leading-relaxed text-mute sm:col-span-7">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
