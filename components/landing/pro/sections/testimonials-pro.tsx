"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import type { PartnerTestimonial } from "@/lib/page-builder/types";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { CARD, Monogram, ProBandHeader, SECTION_Y } from "./_shared";

type TestimonialsProps = SectionProps<"testimonials">;

export function Person({ t }: { t: PartnerTestimonial }) {
  return (
    <figcaption className="flex items-center gap-3">
      <Monogram name={t.name} className="size-9 text-xs" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-ink">{t.name}</span>
        {t.role ? <span className="block truncate text-xs text-mute">{t.role}</span> : null}
      </span>
    </figcaption>
  );
}

/** 1. Masonry-style quote cards. */
export function TestimonialsPro1({ content, ctx }: TestimonialsProps) {
  return (
    <Section id="reviews" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 gap-4 sm:columns-2 lg:columns-3">
          {ctx.testimonials.map((t, i) => (
            <figure key={`${t.name}-${i}`} className={`${CARD} mb-4 break-inside-avoid p-6`}>
              <blockquote className="text-sm leading-relaxed text-ink">{t.quote}</blockquote>
              <div className="mt-5">
                <Person t={t} />
              </div>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 2. Heading column with ruled quotes. */
export function TestimonialsPro2({ content, ctx }: TestimonialsProps) {
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <ProBandHeader align="left" className="lg:col-span-4" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          <div className="border-t border-hairline lg:col-span-8">
            {ctx.testimonials.map((t, i) => (
              <figure key={`${t.name}-${i}`} className="space-y-4 border-b border-hairline py-7">
                <blockquote className="pro-measure text-base leading-relaxed text-ink sm:text-lg">&ldquo;{t.quote}&rdquo;</blockquote>
                <Person t={t} />
              </figure>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. First quote featured, the rest stacked beside it. */
export function TestimonialsPro3({ content, ctx }: TestimonialsProps) {
  const [first, ...rest] = ctx.testimonials;
  return (
    <Section id="reviews" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {first ? (
            <figure className={`${CARD} flex flex-col justify-between gap-8 p-8 ${rest.length ? "lg:col-span-7" : "lg:col-span-12"}`}>
              <Quote className="size-7 text-accent/60" aria-hidden="true" />
              <blockquote className="text-xl leading-relaxed text-ink sm:text-2xl">{first.quote}</blockquote>
              <Person t={first} />
            </figure>
          ) : null}
          {rest.length ? (
            <div className="grid content-start gap-4 lg:col-span-5">
              {rest.map((t, i) => (
                <figure key={`${t.name}-${i}`} className={`${CARD} space-y-4 p-6`}>
                  <blockquote className="text-sm leading-relaxed text-ink">{t.quote}</blockquote>
                  <Person t={t} />
                </figure>
              ))}
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

/** 4. One quote at a time with previous and next. */
export function TestimonialsPro4({ content, ctx }: TestimonialsProps) {
  const [idx, setIdx] = useState(0);
  const list = ctx.testimonials;
  const current = list[idx % Math.max(1, list.length)];
  const step = (by: number) => setIdx((i) => (i + by + list.length) % list.length);
  const arrow = "inline-flex size-11 items-center justify-center rounded-full border border-hairline bg-card text-ink transition hover:border-accent";

  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container size="md" className="text-center">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        {current ? (
          <figure className="mx-auto mt-10 max-w-2xl" aria-live="polite">
            <blockquote className="text-xl leading-relaxed text-ink sm:text-2xl">&ldquo;{current.quote}&rdquo;</blockquote>
            <figcaption className="mt-6 text-sm text-mute">
              <span className="font-semibold text-ink">{current.name}</span>
              {current.role ? ` · ${current.role}` : ""}
            </figcaption>
          </figure>
        ) : null}
        {list.length > 1 ? (
          <div className="mt-8 flex justify-center gap-3">
            <button type="button" onClick={() => step(-1)} aria-label="Previous quote" className={arrow}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next quote" className={arrow}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </Container>
    </Section>
  );
}

/** 5. Quotes separated by hairlines in a lattice. */
export function TestimonialsPro5({ content, ctx }: TestimonialsProps) {
  return (
    <Section id="reviews" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
          {ctx.testimonials.map((t, i) => (
            <figure key={`${t.name}-${i}`} className="flex flex-col justify-between gap-6 border-t border-ink/30 pt-6">
              <blockquote className="text-base leading-relaxed text-ink">{t.quote}</blockquote>
              <Person t={t} />
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}
