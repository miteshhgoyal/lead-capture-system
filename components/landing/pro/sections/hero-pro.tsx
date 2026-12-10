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

/** Editorial split hero: headline + WorkshopTicketPass left, ProLeadForm right. */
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

/** Interactive lab split hero: headline + ModuleCardDeck left, ProLeadForm right. */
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
          <div className="space-y-6 lg:col-span-7">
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

/** Cinema/showcase hero: strong centered/split intro + lower ScrollExpandFrame showcase. */
export function HeroPro3({ content, ctx }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-8 pb-14 lg:pt-14 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-mute">
              <span>{content.badge || ctx.trustLine}</span>
            </div>

            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_rotating"}
              headline={content.headline}
              eyebrow={ctx.brandName}
            />

            <p className="max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {content.highlights.map((h) => (
                <div key={h.title} className="flex items-start gap-3 rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card/80 p-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                    <Icon name={h.icon} className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink">{h.title}</div>
                    <div className="text-[11px] text-mute">{h.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>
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

/** Orbit showcase split hero: headline + OrbitCardRing left, ProLeadForm right. */
export function HeroPro4({ content, ctx }: HeroProps) {
  const orbitItems: OrbitCardItem[] = content.highlights.map((h, i) => ({
    id: `ho-${i}`,
    label: `0${i + 1} · OUTCOME`,
    title: h.title,
    detail: h.body,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_warp"}
              headline={content.headline}
              eyebrow={content.badge || ctx.trustLine}
            />
            <p className="max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>
            <OrbitCardRing items={orbitItems} />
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

/** Playful studio hero: headline + MentorStickerBoard + WorkflowToolsMarquee + ProLeadForm. */
export function HeroPro5({ content, ctx }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-8 pb-14 lg:pt-14 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_rotating"}
              headline={content.headline}
              eyebrow={content.badge || ctx.trustLine}
            />
            <p className="max-w-2xl text-base text-mute sm:text-lg">{content.subheadline}</p>
            <MentorStickerBoard />
            <WorkflowToolsMarquee items={content.highlights.map((h) => h.title)} />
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
