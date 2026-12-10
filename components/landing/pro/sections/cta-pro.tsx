"use client";

import { ArrowUpRight } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { RotatingClassSeal } from "../headlines/RotatingClassSeal";

type CtaProps = SectionProps<"cta">;

/** Callout banner paired with RotatingClassSeal. */
export function CtaPro1({ content }: CtaProps) {
  return (
    <Section className="py-16 lg:py-24">
      <Container size="lg">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card p-7 shadow-lg sm:flex-row sm:items-center sm:p-12">
          <div className="max-w-xl space-y-3">
            <span className="pro-mono text-xs font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
              {content.eyebrow}
            </span>
            <h2 className="rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{content.title}</h2>
            <p className="text-sm text-mute sm:text-base">{content.body}</p>
            <div className="pt-2">
              <CtaButton className="min-h-[48px] px-6 py-3 text-base">
                {content.button} <ArrowUpRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>
          <RotatingClassSeal size={112} centerLabel="FREE" className="self-center" />
        </div>
      </Container>
    </Section>
  );
}

/** Minimal architectural CTA strip. */
export function CtaPro2({ content }: CtaProps) {
  return (
    <Section className="border-t border-hairline py-16 lg:py-24">
      <Container size="md" className="text-center">
        <span className="pro-mono text-xs font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
          {content.eyebrow}
        </span>
        <h2 className="rt-h mt-3 text-3xl font-bold tracking-tight text-ink sm:text-5xl">{content.title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm text-mute sm:text-base">{content.body}</p>
        <div className="mt-8">
          <CtaButton className="min-h-[48px] px-8 py-3.5 text-base">{content.button}</CtaButton>
        </div>
      </Container>
    </Section>
  );
}
