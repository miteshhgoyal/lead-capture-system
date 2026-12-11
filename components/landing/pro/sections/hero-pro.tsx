"use client";

import { ArrowDown, ArrowRight, Phone } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import { GraphPaper } from "../../fx/backgrounds";
import { Reveal } from "../../motion/Reveal";
import type { SectionProps } from "../../sections/types";
import { CtaButton, HeroForm } from "../../sections/ui";
import { HeroHeadline } from "../headlines/HeroHeadline";
import { MentorStickerBoard } from "../proof/MentorStickerBoard";
import { AsciiMonogramAccent } from "../visuals/AsciiMonogramAccent";
import { ModuleCardDeck } from "../visuals/ModuleCardDeck";
import { OrbitCardRing, type OrbitCardItem } from "../visuals/OrbitCardRing";
import { SessionFlowCanvas } from "../visuals/SessionFlowCanvas";
import { WorkshopTicketPass } from "../visuals/WorkshopTicketPass";
import { WorkflowToolsMarquee } from "../widgets/WorkflowToolsMarquee";

type HeroProps = SectionProps<"hero">;

function HeroMetaStrip({
  badge,
  mentorName,
  archetype,
  rightText,
}: {
  badge: string;
  mentorName: string;
  archetype?: HeroProps["ctx"]["archetype"];
  rightText: string;
}) {
  const byLabel = archetype === "webinar" || !archetype ? "MENTOR" : "BY";
  return (
    <div className="pro-mono flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-hairline py-2.5 text-[11px] uppercase tracking-[0.12em] text-mute">
      <span className="inline-flex items-center gap-2 text-ink">
        <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
        {badge}
      </span>
      <span>
        {byLabel} · {mentorName}
      </span>
      <span className="hidden sm:inline">{rightText}</span>
    </div>
  );
}

/** 1. Asymmetric 7/5 Editorial Split: meta rule + headline + WorkshopTicketPass left, HeroForm right. */
export function HeroPro1({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const ticketVar = resolveVariant<{ notch: "perforated" | "ruled"; specDensity: "3-col" | "minimal" }>(
    "visual_ticket-pass",
    ctx.variantConfig
  );

  return (
    <section className="relative overflow-hidden pt-8 pb-14 lg:pt-12 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <HeroMetaStrip
          badge={content.badge || ctx.trustLine}
          mentorName={ctx.mentorName}
          archetype={ctx.archetype}
          rightText={bundle.heroMetaRight}
        />

        <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:mt-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-7">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_editorial"}
              headline={content.headline}
              eyebrow={content.badge || ctx.trustLine}
              archetype={ctx.archetype}
              variantConfig={ctx.variantConfig}
            />
            <Reveal eager delay={120} as="p" className="pro-measure text-base leading-relaxed text-mute sm:text-lg">
              {content.subheadline}
            </Reveal>

            <WorkshopTicketPass
              brandName={ctx.brandName}
              mentorName={ctx.mentorName}
              highlights={content.highlights.map((h) => h.title)}
              ctaLabel={content.mobileCta || bundle.ticketCta}
              headerLabel={bundle.ticketHeader}
              subtitlePrefix={bundle.ticketSubtitlePrefix}
              specs={bundle.ticketSpecs}
              notch={ticketVar.notch}
              specDensity={ticketVar.specDensity}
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

/** 2. Reversed Interactive Lab: Action panel on LEFT (5 cols), Headline + Draggable ModuleCardDeck on RIGHT (7 cols). */
export function HeroPro2({ content, ctx }: HeroProps) {
  const deckVar = resolveVariant<{ auto: boolean; skew: "subtle" | "dramatic" | "flat" }>(
    "visual_module-deck",
    ctx.variantConfig
  );
  const deckCards = content.highlights.map((h, i) => ({
    id: `h-${i}`,
    tag: `HIGHLIGHT 0${i + 1}`,
    title: h.title,
    summary: h.body,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-12 lg:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="order-2 lg:sticky lg:top-24 lg:order-1 lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>

          <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
            <div className="pro-mono inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-card/85 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-mute">
              <span className="size-2 rounded-full bg-up" aria-hidden="true" />
              <span>{content.badge || ctx.trustLine}</span>
            </div>

            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_blueprint"}
              headline={content.headline}
              eyebrow={ctx.brandName}
              archetype={ctx.archetype}
              variantConfig={ctx.variantConfig}
            />

            <p className="pro-measure text-base leading-relaxed text-mute sm:text-lg">{content.subheadline}</p>

            <div className="pt-2">
              <ModuleCardDeck cards={deckCards} auto={deckVar.auto} skew={deckVar.skew} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 3. Centered Monument Layout: centered headline + 1px hairline lattice highlights -> action -> specimen strip. */
export function HeroPro3({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);

  return (
    <section className="relative overflow-hidden pt-10 pb-16 lg:pt-14 lg:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-5 text-center">
          <div className="pro-mono inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-card/85 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-mute">
            <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
            <span>{content.badge || ctx.trustLine}</span>
          </div>

          <HeroHeadline
            treatment={ctx.headlineTreatment ?? "headline_rotating"}
            headline={content.headline}
            eyebrow={ctx.brandName}
            archetype={ctx.archetype}
            variantConfig={ctx.variantConfig}
          />

          <p className="pro-measure mx-auto text-base leading-relaxed text-mute sm:text-lg">{content.subheadline}</p>
        </div>

        <div className="pro-lattice mx-auto mt-10 max-w-5xl grid-cols-2 sm:grid-cols-4">
          {content.highlights.map((h, i) => (
            <div key={h.title} className="pro-lattice-cell flex flex-col justify-between p-4 text-left sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <Icon name={h.icon} className="size-4" aria-hidden="true" />
                </span>
                <span className="pro-mono text-[10px] font-bold text-mute">0{i + 1}</span>
              </div>
              <div className="mt-4">
                <div className="text-xs font-bold text-ink sm:text-sm">{h.title}</div>
                <div className="mt-1 text-[11px] leading-relaxed text-mute">{h.body}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-xl">
          <HeroForm ctx={ctx} />
        </div>

        <div className="mt-10 rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card px-6 py-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="pro-mono text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--accent-text, var(--accent))" }}>
              {bundle.scrollExpandBadge}
            </span>
            <div className="flex flex-wrap gap-2">
              {bundle.scrollExpandTags.map((tag) => (
                <span key={tag} className="rounded-lg border border-hairline bg-bg px-3 py-1 text-xs font-medium text-mute">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 4. Panoramic Top Band + Lower Orbit Showcase Stage (full-width headline top, OrbitCardRing + Action split below). */
export function HeroPro4({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const orbitVar = resolveVariant<{ spin: "manual" | "slow"; float: boolean; depth: "deep" | "flat" }>(
    "visual_orbit-ring",
    ctx.variantConfig
  );
  const orbitItems: OrbitCardItem[] = content.highlights.map((h, i) => ({
    id: `ho-${i}`,
    label: `0${i + 1} · FOCUS`,
    title: h.title,
    detail: h.body,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-12 lg:pb-24">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="space-y-4 border-b border-hairline pb-8">
          <HeroMetaStrip
            badge={content.badge || ctx.trustLine}
            mentorName={ctx.mentorName}
            archetype={ctx.archetype}
            rightText={bundle.heroMetaRight}
          />
          <div className="max-w-5xl pt-2">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_warp"}
              headline={content.headline}
              eyebrow={ctx.brandName}
              archetype={ctx.archetype}
              variantConfig={ctx.variantConfig}
            />
            <p className="pro-measure mt-4 text-base leading-relaxed text-mute sm:text-lg">{content.subheadline}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <OrbitCardRing
              items={orbitItems}
              spin={orbitVar.spin}
              float={orbitVar.float}
              depth={orbitVar.depth}
            />
          </div>
          <div className="lg:col-span-5">
            <HeroForm ctx={ctx} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** 5. Framed Magazine Studio 6/6 Split: MentorStickerBoard + WorkflowToolsMarquee + Action. */
export function HeroPro5({ content, ctx }: HeroProps) {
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
    <section className="relative overflow-hidden pt-6 pb-14 lg:pt-10 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card/80 p-5 backdrop-blur-xs sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-5 lg:col-span-6">
              <HeroHeadline
                treatment={ctx.headlineTreatment ?? "headline_rotating"}
                headline={content.headline}
                eyebrow={content.badge || ctx.trustLine}
                archetype={ctx.archetype}
                variantConfig={ctx.variantConfig}
              />
              <p className="pro-measure text-base leading-relaxed text-mute sm:text-lg">{content.subheadline}</p>
              <MentorStickerBoard
                items={bundle.stickers}
                tilt={stickerVar.tilt}
                badgeTone={stickerVar.badgeTone}
              />
              <WorkflowToolsMarquee
                items={content.highlights.map((h) => h.title)}
                direction={marqueeVar.direction}
                outline={marqueeVar.outline}
                speed={marqueeVar.speed}
              />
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

/** 6. Studio Interactive Node-Flow Hero: meta bar, SessionFlowCanvas + sticky Action panel. */
export function HeroPro6({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const flowVar = resolveVariant<{ connector: "dashed" | "solid"; surface: "dots" | "plain" }>(
    "visual_session-flow",
    ctx.variantConfig
  );
  const nodes = content.highlights.slice(0, 3).map((h, i) => ({
    id: `sf-${i}`,
    step: `0${i + 1}`,
    title: h.title,
    detail: h.body,
    tag: `STAGE 0${i + 1}`,
  }));

  return (
    <section className="relative overflow-hidden pt-8 pb-14 lg:pt-12 lg:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <HeroMetaStrip
          badge={content.badge || ctx.trustLine}
          mentorName={ctx.mentorName}
          archetype={ctx.archetype}
          rightText={bundle.heroMetaRight}
        />

        <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:mt-10 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <HeroHeadline
              treatment={ctx.headlineTreatment ?? "headline_editorial"}
              headline={content.headline}
              eyebrow={ctx.brandName}
              archetype={ctx.archetype}
              variantConfig={ctx.variantConfig}
            />
            <Reveal eager delay={120} as="p" className="pro-measure text-base leading-relaxed text-mute sm:text-lg">
              {content.subheadline}
            </Reveal>

            <SessionFlowCanvas
              nodes={nodes}
              brandName={ctx.brandName}
              sectionBadge={bundle.ticketHeader}
              connector={flowVar.connector}
              surface={flowVar.surface}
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

/**
 * 7. Editorial Display / ASCII / CursorGrid Monument Hero:
 * Full-width oversized typography or live ASCII canvas with single clean primary action.
 */
export function HeroPro7({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const heroVar = resolveVariant<{
    alignment: "left" | "split-right";
    stageMode: "editorial-type" | "ascii-monogram" | "interactive-grid";
    displayWeight: "bold" | "regular";
  }>("hero_pro7", ctx.variantConfig);
  const asciiVar = resolveVariant<{ charset: "rampA" | "rampB"; waves: boolean; scramble: boolean }>(
    "visual_ascii-monogram",
    ctx.variantConfig
  );
  const cgVar = resolveVariant<{
    gridStyle: "lines" | "dashed" | "dots" | "crosses";
    highlight: "area" | "cell";
    falloff: "linear" | "smooth" | "sharp";
    ambient: boolean;
  }>("backdrop_cursor-grid", ctx.variantConfig);

  const resolvedCtaMode = ctx.ctaMode ?? (ctx.archetype === "webinar" ? "form" : bundle.ctaMode);
  const useAscii = heroVar.stageMode === "ascii-monogram";
  const useGridBg = heroVar.stageMode === "interactive-grid";

  return (
    <section className="relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-28">
      {useGridBg ? (
        <GraphPaper
          fade="b"
          gridStyle={cgVar.gridStyle}
          highlight={cgVar.highlight}
          falloff={cgVar.falloff}
          ambient={cgVar.ambient}
        />
      ) : null}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <HeroMetaStrip
          badge={content.badge || ctx.trustLine}
          mentorName={ctx.mentorName}
          archetype={ctx.archetype}
          rightText={bundle.heroMetaRight}
        />

        <div
          className={`mt-10 grid grid-cols-1 gap-10 lg:mt-14 ${
            heroVar.alignment === "split-right" || useAscii || resolvedCtaMode === "form"
              ? "lg:grid-cols-12 lg:items-end"
              : ""
          }`}
        >
          <div
            className={`space-y-6 ${
              useAscii || resolvedCtaMode === "form"
                ? "lg:col-span-7"
                : heroVar.alignment === "split-right"
                  ? "lg:col-span-8"
                  : "max-w-5xl"
            }`}
          >
            <div className={heroVar.displayWeight === "regular" ? "font-normal" : ""}>
              <HeroHeadline
                treatment={ctx.headlineTreatment ?? "headline_editorial"}
                headline={content.headline}
                eyebrow={ctx.brandName}
                archetype={ctx.archetype}
                variantConfig={ctx.variantConfig}
              />
            </div>

            <p className="pro-measure text-base leading-relaxed text-mute sm:text-xl">
              {content.subheadline}
            </p>

            {resolvedCtaMode === "button" || resolvedCtaMode === "call" ? (
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {resolvedCtaMode === "call" ? (
                  <a
                    href={`tel:${(ctx.phone || bundle.form.callNumber).replace(/[^\d+]/g, "")}`}
                    className="rt-btn inline-flex min-h-[48px] items-center gap-2 px-7 py-3.5 text-sm font-semibold sm:text-base"
                  >
                    <Phone className="size-4" aria-hidden="true" />
                    {ctx.primaryCta || content.mobileCta || bundle.form.callLabel}
                  </a>
                ) : (
                  <CtaButton
                    href={ctx.ctaHref || "#offer"}
                    className="min-h-[48px] px-7 py-3.5 text-sm sm:text-base"
                  >
                    {ctx.primaryCta || content.mobileCta} <ArrowRight className="size-4" aria-hidden="true" />
                  </CtaButton>
                )}
                <span className="pro-mono text-[11px] uppercase tracking-wider text-mute">
                  {bundle.form.trustNote}
                </span>
              </div>
            ) : null}
          </div>

          {useAscii ? (
            <div className="space-y-6 lg:col-span-5">
              <AsciiMonogramAccent
                label={ctx.brandName}
                subtitle={bundle.headlineAnnotation}
                mode="hero"
                charset={asciiVar.charset}
                waves={asciiVar.waves}
                scramble={asciiVar.scramble}
              />
              {resolvedCtaMode === "form" || resolvedCtaMode === "email" ? <HeroForm ctx={ctx} /> : null}
            </div>
          ) : resolvedCtaMode === "form" || resolvedCtaMode === "email" ? (
            <div className="lg:col-span-5">
              <HeroForm ctx={ctx} />
            </div>
          ) : heroVar.alignment === "split-right" ? (
            <div className="lg:col-span-4">
              <dl className="divide-y divide-hairline border-y border-hairline text-xs">
                {content.highlights.slice(0, 3).map((h, i) => (
                  <div key={h.title} className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="pro-mono text-[10px] uppercase tracking-wider text-mute">0{i + 1}</dt>
                    <dd className="text-right font-semibold text-ink">{h.title}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
