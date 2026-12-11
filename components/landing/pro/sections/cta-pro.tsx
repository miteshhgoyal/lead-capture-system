"use client";

import { ArrowUpRight } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section } from "../../sections/ui";
import { RotatingClassSeal } from "../headlines/RotatingClassSeal";
import { MentorStickerBoard } from "../proof/MentorStickerBoard";
import { WorkflowToolsMarquee } from "../widgets/WorkflowToolsMarquee";

type CtaProps = SectionProps<"cta">;

/** 1. Callout banner paired with RotatingClassSeal. */
export function CtaPro1({ content, ctx }: CtaProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const sealVar = resolveVariant<{
    ring: "thin" | "double" | "dashed";
    fill: "accent" | "ink" | "outline";
    direction: "cw" | "ccw";
    hover: "pause" | "speedUp" | "slowDown";
  }>("headline_seal", ctx.variantConfig);

  return (
    <Section className="border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card p-7 sm:flex-row sm:items-center sm:p-12">
          <div className="max-w-xl space-y-3">
            <span
              className="pro-mono text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--accent-text, var(--accent))" }}
            >
              {content.eyebrow}
            </span>
            <h2 className="rt-h text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-4xl lg:leading-[1.06]">
              {content.title}
            </h2>
            <p className="pro-measure text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
            <div className="pt-2">
              <CtaButton className="min-h-[48px] px-6 py-3 text-base">
                {content.button} <ArrowUpRight className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>
          <RotatingClassSeal
            size={112}
            text={bundle.sealRingText}
            centerLabel={bundle.sealCenterLabel}
            ring={sealVar.ring}
            fill={sealVar.fill}
            direction={sealVar.direction}
            hover={sealVar.hover}
            className="self-center"
          />
        </div>
      </Container>
    </Section>
  );
}

/** 2. Minimal Architectural Close CTA. */
export function CtaPro2({ content }: CtaProps) {
  return (
    <Section className="border-t border-hairline py-20 lg:py-32">
      <Container size="md" className="text-center">
        <span
          className="pro-mono text-[11px] font-bold uppercase tracking-[0.14em]"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          {content.eyebrow}
        </span>
        <h2 className="rt-h mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-[-0.04em] text-ink sm:text-5xl lg:text-[56px] lg:leading-[1.02]">
          {content.title}
        </h2>
        <p className="pro-measure mx-auto mt-5 text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
        <div className="mt-8">
          <CtaButton className="min-h-[48px] px-8 py-3.5 text-base">
            {content.button} <ArrowUpRight className="size-4" aria-hidden="true" />
          </CtaButton>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Sticker-backed final pass invitation with subtle WorkflowToolsMarquee (respects max 1 marquee/page). */
export function CtaPro3({ content, ctx }: CtaProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const stickerVar = resolveVariant<{ tilt: "organic" | "level"; badgeTone: "mixed" | "mono" }>(
    "proof_sticker-board",
    ctx.variantConfig
  );
  const marqueeVar = resolveVariant<{ direction: "left" | "right"; outline: boolean; speed: "normal" | "slow" }>(
    "ambient_tools-marquee",
    ctx.variantConfig
  );

  return (
    <Section className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container size="lg">
        <div className="space-y-6 rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card p-7 sm:p-10">
          <MentorStickerBoard
            items={bundle.stickers}
            tilt={stickerVar.tilt}
            badgeTone={stickerVar.badgeTone}
          />
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-xl space-y-2">
              <span
                className="pro-mono text-[11px] font-bold uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-text, var(--accent))" }}
              >
                {content.eyebrow}
              </span>
              <h2 className="rt-h text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-4xl">{content.title}</h2>
              <p className="pro-measure text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
            </div>
            <CtaButton className="min-h-[48px] shrink-0 px-7 py-3 text-base">
              {content.button} <ArrowUpRight className="size-4" aria-hidden="true" />
            </CtaButton>
          </div>
          {ctx.disableCtaMarquee ? null : (
            <WorkflowToolsMarquee
              items={bundle.marqueeItems}
              direction={marqueeVar.direction}
              outline={marqueeVar.outline}
              speed={marqueeVar.speed}
            />
          )}
        </div>
      </Container>
    </Section>
  );
}
