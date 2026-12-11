"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, Section, initials } from "../../sections/ui";
import { HelpfulToggle } from "../proof/HelpfulToggle";
import { TestimonialReactions } from "../proof/TestimonialReactions";
import { OrbitCardRing, type OrbitCardItem } from "../visuals/OrbitCardRing";
import { ProBandHeader } from "./_shared";

type TestimonialsProps = SectionProps<"testimonials">;

/** 1. Real partner testimonials with zero-fake-count interactive reactions. */
export function TestimonialsPro1({ content, ctx }: TestimonialsProps) {
  const rxnVar = resolveVariant<{ set: "Work" | "Classic" | "Hearts"; pillStyle: "outline" | "soft" }>(
    "proof_reactions",
    ctx.variantConfig
  );

  return (
    <Section id="reviews" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="pro-lattice mt-12 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {ctx.testimonials.map((t, i) => (
            <figure key={`${t.name}-${i}`} className="pro-lattice-cell flex flex-col justify-between p-6">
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
                <TestimonialReactions set={rxnVar.set} pillStyle={rxnVar.pillStyle} />
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 2. Editorial quote rail paired with HelpfulToggle (no invented numbers). */
export function TestimonialsPro2({ content, ctx }: TestimonialsProps) {
  const helpfulVar = resolveVariant<{ effect: "Bloom" | "Firework"; color: "accent" | "ink" }>(
    "proof_helpful",
    ctx.variantConfig
  );

  return (
    <Section id="reviews" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <div className="border-t border-hairline lg:col-span-8">
            {ctx.testimonials.map((t, i) => (
              <figure
                key={`${t.name}-${i}`}
                className="flex flex-col justify-between gap-4 border-b border-hairline py-6 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <blockquote className="pro-measure text-sm leading-relaxed text-ink sm:text-base">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <figcaption className="pro-mono mt-3 text-[11px] font-semibold uppercase tracking-wider text-mute">
                    {t.name}
                    {t.role ? ` · ${t.role}` : ""}
                  </figcaption>
                </div>
                <div className="shrink-0">
                  <HelpfulToggle
                    label="Helpful"
                    activeLabel="Helpful ✓"
                    effect={helpfulVar.effect}
                    color={helpfulVar.color}
                  />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Orbiting carousel of partner testimonials. */
export function TestimonialsPro3({ content, ctx }: TestimonialsProps) {
  const orbitVar = resolveVariant<{ spin: "manual" | "slow"; float: boolean; depth: "deep" | "flat" }>(
    "visual_orbit-ring",
    ctx.variantConfig
  );
  const orbitCards: OrbitCardItem[] = ctx.testimonials.map((t, i) => ({
    id: `to-${i}`,
    label: t.role ? `${t.name} · ${t.role}` : t.name,
    title: t.name,
    detail: t.quote,
  }));

  return (
    <Section id="reviews" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10">
          <OrbitCardRing
            items={orbitCards}
            spin={orbitVar.spin}
            float={orbitVar.float}
            depth={orbitVar.depth}
          />
        </div>
      </Container>
    </Section>
  );
}

/** 4. Large-format Editorial Quote Spotlight with prev/next pills & dot indicators. */
export function TestimonialsPro4({ content, ctx }: TestimonialsProps) {
  const list =
    ctx.testimonials.length > 0
      ? ctx.testimonials
      : [{ name: ctx.mentorName, role: ctx.brandName, quote: "Clear structure and deliberate execution throughout." }];
  const [idx, setIdx] = useState(0);
  const current = list[idx % list.length];

  const prev = () => setIdx((i) => (i - 1 + list.length) % list.length);
  const next = () => setIdx((i) => (i + 1) % list.length);

  return (
    <Section id="reviews" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />

        <div className="mt-10 rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-6 sm:p-10">
          <blockquote className="rt-h text-xl font-medium leading-snug tracking-tight text-ink sm:text-3xl sm:leading-[1.2]">
            &ldquo;{current.quote}&rdquo;
          </blockquote>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/12 text-xs font-bold text-ink" aria-hidden="true">
                {initials(current.name)}
              </span>
              <div>
                <div className="text-sm font-bold text-ink">{current.name}</div>
                {current.role ? <div className="pro-mono text-[11px] uppercase tracking-wider text-mute">{current.role}</div> : null}
              </div>
            </div>

            {list.length > 1 ? (
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                  {list.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${i === idx ? "w-6 bg-accent" : "w-1.5 bg-hairline-strong"}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prev}
                    aria-label="Previous quote"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-hairline-strong bg-bg text-ink transition hover:border-accent"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    aria-label="Next quote"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-hairline-strong bg-bg text-ink transition hover:border-accent"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
