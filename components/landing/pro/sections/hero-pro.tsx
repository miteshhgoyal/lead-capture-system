"use client";

import { ArrowDown } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { Reveal } from "../../motion/Reveal";
import type { SectionProps } from "../../sections/types";
import { CtaButton, HeroForm } from "../../sections/ui";
import { HeroHeadline } from "../headlines/HeroHeadline";
import { MentorStickerBoard } from "../proof/MentorStickerBoard";
import { ModuleCardDeck } from "../visuals/ModuleCardDeck";
import { OrbitCardRing, type OrbitCardItem } from "../visuals/OrbitCardRing";
import { ScrollExpandFrame } from "../visuals/ScrollExpandFrame";
import { WorkshopTicketPass } from "../visuals/WorkshopTicketPass";
import { WorkflowToolsMarquee } from "../widgets/WorkflowToolsMarquee";

type HeroProps = SectionProps<"hero">;

/** 1. Asymmetric 7/5 Editorial Split: headline + WorkshopTicketPass left, ProLeadForm right. */
export function HeroPro1({ content, ctx }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-8 pb-14 lg:pt-14 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_editorial"}
              headline={content.headline}
              eyebrow={content.badge || ctx.trustLine}
            />
            <Reveal eager delay={120} as="p" className="max-w-2xl text-base text-mute sm:text-lg">
              {content.subheadline}
            </Reveal>

            <WorkshopTicketPass
              brandName={ctx.brandName}
              mentorName={ctx.mentorName}
              highlights={content.highlights.map((h) => h.title)}
            />

            <div className="block lg:hidden">
              <CtaButton className="min-h-[48px] w-full py-3.5 text-center text-sm">
                {content.mobileCta} <ArrowDown className="size-4" aria-hidden="true" />
              </CtaButton>
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** 2. Reversed Interactive Lab: Form on LEFT (5 cols), Headline + Draggable ModuleCardDeck on RIGHT (7 cols). */
export function HeroPro2({ content, ctx }: HeroProps) {
  const deckCards = content.highlights.map((h, i) => ({
    id: `h-${i}`,
    tag: `PILLAR 0${i + 1}`,
    title: h.title,
    summary: h.body,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="order-2 lg:sticky lg:top-24 lg:order-1 lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>

          <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-mute">
              <span className="size-2 rounded-full bg-up" aria-hidden="true" />
              <span>{content.badge || ctx.trustLine}</span>
            </div>

            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_blueprint"}
              headline={content.headline}
              eyebrow={ctx.brandName}
            />

            <p className="max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>

            <div className="pt-2">
              <ModuleCardDeck cards={deckCards} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 3. Centered Monument Layout (zero sidebar split): centered headline + horizontal pills -> inline form -> full ScrollExpandFrame. */
export function HeroPro3({ content, ctx }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-mute">
            <span>{content.badge || ctx.trustLine}</span>
          </div>

          <HeroHeadline
            treatment={ctx.headlineTreatment ?? "headline_rotating"}
            headline={content.headline}
            eyebrow={ctx.brandName}
          />

          <p className="mx-auto max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>
        </div>

        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
          {content.highlights.map((h) => (
            <div key={h.title} className="rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card/85 p-3.5 text-left">
              <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Icon name={h.icon} className="size-4" aria-hidden="true" />
              </span>
              <div className="mt-2 text-xs font-bold text-ink">{h.title}</div>
              <div className="mt-0.5 text-[11px] text-mute">{h.body}</div>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-xl">
          <HeroForm ctx={ctx} />
        </div>

        <div className="mt-12">
          <ScrollExpandFrame
            title={`Inside ${ctx.brandName}'s Live Session`}
            subtitle={content.subheadline}
            mentorName={ctx.mentorName}
            videoUrl={ctx.introVideoUrl}
          />
        </div>
      </div>
    </section>
  );
}

/** 4. Panoramic Top Band + Lower Orbit Showcase Stage (full-width headline top, OrbitCardRing + Form split below). */
export function HeroPro4({ content, ctx }: HeroProps) {
  const orbitItems: OrbitCardItem[] = content.highlights.map((h, i) => ({
    id: `ho-${i}`,
    label: `0${i + 1} · OUTCOME`,
    title: h.title,
    detail: h.body,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl space-y-4 border-b border-hairline pb-8">
          <HeroHeadline
            treatment={ctx.headlineTreatment ?? "headline_warp"}
            headline={content.headline}
            eyebrow={content.badge || ctx.trustLine}
          />
          <p className="max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>
        </div>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <OrbitCardRing items={orbitItems} />
          </div>
          <div className="lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** 5. Framed Magazine Studio 6/6 Split: rounded tinted card container, MentorStickerBoard + WorkflowToolsMarquee + Form. */
export function HeroPro5({ content, ctx }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-6 pb-14 lg:pt-10 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card/70 p-5 shadow-sm backdrop-blur-xs sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-5 lg:col-span-6">
              <HeroHeadline
                treatment={ctx.headlineTreatment ?? "headline_rotating"}
                headline={content.headline}
                eyebrow={content.badge || ctx.trustLine}
              />
              <p className="text-base text-mute sm:text-lg">{content.subheadline}</p>
              <MentorStickerBoard />
              <WorkflowToolsMarquee items={content.highlights.map((h) => h.title)} />
              <div className="block lg:hidden">
                <CtaButton className="min-h-[48px] w-full py-3.5 text-center text-sm">
                  {content.mobileCta} <ArrowDown className="size-4" aria-hidden="true" />
                </CtaButton>
              </div>
            </div>
            <div className="lg:col-span-6">
              <HeroForm ctx={ctx} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
