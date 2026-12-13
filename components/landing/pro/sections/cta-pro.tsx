"use client";

import { ArrowRight } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { CARD, Kicker, Monogram, SECTION_Y } from "./_shared";

type CtaProps = SectionProps<"cta">;

const H2 = "rt-h text-[1.75rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.25rem]";

function Button({ label, className = "" }: { label: string; className?: string }) {
  return (
    <CtaButton className={`min-h-[48px] px-7 text-sm ${className}`.trim()}>
      {label} <ArrowRight className="size-4" aria-hidden="true" />
    </CtaButton>
  );
}

/** 1. Card with copy left and action right. */
export function CtaPro1({ content }: CtaProps) {
  return (
    <Section className={SECTION_Y}>
      <Container size="lg">
        <div className={`${CARD} flex flex-col justify-between gap-7 p-7 sm:p-11 md:flex-row md:items-center`}>
          <div className="max-w-xl space-y-3">
            <Kicker>{content.eyebrow}</Kicker>
            <h2 className={H2}>{content.title}</h2>
            <p className="text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
          </div>
          <Button label={content.button} className="shrink-0" />
        </div>
      </Container>
    </Section>
  );
}

/** 2. Quiet centred close. */
export function CtaPro2({ content }: CtaProps) {
  return (
    <Section className="border-t border-hairline py-20 lg:py-28">
      <Container size="md" className="flex flex-col items-center text-center">
        <Kicker center>{content.eyebrow}</Kicker>
        <h2 className={`${H2} mt-4 max-w-2xl`}>{content.title}</h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
        <Button label={content.button} className="mt-8" />
      </Container>
    </Section>
  );
}

/** 3. Host-signed invitation. */
export function CtaPro3({ content, ctx }: CtaProps) {
  return (
    <Section className={`rt-tint ${SECTION_Y}`}>
      <Container size="md">
        <div className={`${CARD} p-7 sm:p-11`}>
          <Kicker>{content.eyebrow}</Kicker>
          <h2 className={`${H2} mt-4`}>{content.title}</h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
          <div className="mt-8 flex flex-col gap-5 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Monogram name={ctx.mentorName} />
              <div>
                <div className="text-sm font-semibold text-ink">{ctx.mentorName}</div>
                <div className="text-xs text-mute">{ctx.trustLine}</div>
              </div>
            </div>
            <Button label={content.button} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Split between rules. */
export function CtaPro4({ content, ctx }: CtaProps) {
  return (
    <Section className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 border-y border-ink/30 py-12 lg:grid-cols-12 lg:gap-14">
          <h2 className={`${H2} lg:col-span-7`}>{content.title}</h2>
          <div className="space-y-5 lg:col-span-5">
            <p className="text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
            <div className="flex flex-wrap items-center gap-4">
              <Button label={content.button} />
              <span className="text-xs text-mute">{ctx.trustLine}</span>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
