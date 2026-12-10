"use client";

import { Quote } from "lucide-react";
import type { SectionProps } from "../../sections/types";
import { Container, Section, SectionHeader, initials } from "../../sections/ui";
import { HelpfulToggle } from "../proof/HelpfulToggle";
import { TestimonialReactions } from "../proof/TestimonialReactions";
import { OrbitCardRing, type OrbitCardItem } from "../visuals/OrbitCardRing";

type TestimonialsProps = SectionProps<"testimonials">;

/** Real partner testimonials with zero-fake-count interactive emoji reactions. */
export function TestimonialsPro1({ content, ctx }: TestimonialsProps) {
  return (
    <Section id="reviews" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ctx.testimonials.map((t, i) => (
            <figure
              key={`${t.name}-${i}`}
              className="flex flex-col justify-between rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-6 shadow-xs"
            >
              <blockquote>
                <Quote className="size-5 text-accent/50" aria-hidden="true" />
                <p className="mt-3 text-sm leading-relaxed text-ink">{t.quote}</p>
              </blockquote>
              <figcaption className="mt-6 space-y-4 border-t border-hairline pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-ink" aria-hidden="true">
                    {initials(t.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-ink">{t.name}</div>
                    {t.role ? <div className="truncate text-xs text-mute">{t.role}</div> : null}
                  </div>
                </div>
                <TestimonialReactions />
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Editorial quote rail paired with HelpfulToggle (no invented numbers). */
export function TestimonialsPro2({ content, ctx }: TestimonialsProps) {
  return (
    <Section id="reviews" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <div className="space-y-4 lg:col-span-8">
            {ctx.testimonials.map((t, i) => (
              <figure
                key={`${t.name}-${i}`}
                className="flex flex-col justify-between gap-4 rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-6 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <blockquote className="text-sm leading-relaxed text-ink sm:text-base">{t.quote}</blockquote>
                  <figcaption className="mt-3 text-xs font-semibold text-mute">
                    {t.name}
                    {t.role ? ` · ${t.role}` : ""}
                  </figcaption>
                </div>
                <div className="shrink-0">
                  <HelpfulToggle label="Helpful" activeLabel="Helpful ✓" />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Orbiting carousel of partner testimonials + helpful confirmation. */
export function TestimonialsPro3({ content, ctx }: TestimonialsProps) {
  const orbitCards: OrbitCardItem[] = ctx.testimonials.map((t, i) => ({
    id: `to-${i}`,
    label: t.role ? `${t.name} · ${t.role}` : t.name,
    title: t.name,
    detail: t.quote,
  }));

  return (
    <Section id="reviews" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10">
          <OrbitCardRing items={orbitCards} />
        </div>
      </Container>
    </Section>
  );
}
