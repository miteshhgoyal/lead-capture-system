"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { ElasticTopicPills } from "../widgets/ElasticTopicPills";
import { FlashcardReviewDeck } from "../widgets/FlashcardReviewDeck";
import { KeywordCascade } from "../widgets/KeywordCascade";
import { SkillMixChart } from "../widgets/SkillMixChart";
import { SyllabusCoverageMeter } from "../widgets/SyllabusCoverageMeter";
import { ProBandHeader } from "./_shared";

type FeaturesProps = SectionProps<"features">;

/** 1. SyllabusCoverageMeter paired with 1px hairline lattice pillars. */
export function FeaturesPro1({ content, ctx }: FeaturesProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const meterVar = resolveVariant<{ view: "bar" | "dots"; colour: "Accent" | "Mono" }>(
    "widget_syllabus-meter",
    ctx.variantConfig
  );
  const slices = content.items.slice(0, 4).map((item, idx) => ({
    id: `f-${idx}`,
    name: item.title.split(" ").slice(0, 2).join(" "),
    percent: [35, 30, 20, 15][idx] ?? 25,
    summary: item.body,
  }));

  return (
    <Section id="learn" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <SyllabusCoverageMeter
              slices={slices}
              eyebrow={bundle.syllabusMeter.eyebrow}
              summaryLabel={bundle.syllabusMeter.summaryLabel}
              view={meterVar.view}
              colour={meterVar.colour}
            />
          </div>

          <div className="pro-lattice grid-cols-1 sm:grid-cols-2 lg:col-span-7">
            {content.items.map((item, i) => (
              <div key={item.title} className="pro-lattice-cell pro-sheen flex flex-col justify-between p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <Icon name={item.icon} className="size-5" aria-hidden="true" />
                  </span>
                  <span className="pro-mono text-[11px] font-bold text-mute">0{i + 1}</span>
                </div>
                <div className="mt-6">
                  <h3 className="rt-h text-lg font-bold tracking-tight text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. SkillMixChart + KeywordCascade breakdown: 4-column hairline lattice + 7/5 interactive studio. */
export function FeaturesPro2({ content, ctx }: FeaturesProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const mixVar = resolveVariant<{ colour: "Accent" | "Mono"; periodToggle: boolean }>(
    "widget_skill-mix",
    ctx.variantConfig
  );
  const cascadeVar = resolveVariant<{
    variant: "tiles" | "text";
    split: "words" | "letters";
    trigger: "scroll" | "click" | "hover";
    order: "sequential" | "center-out";
  }>("ambient_keyword-cascade", ctx.variantConfig);

  const words = content.items.flatMap((i) => i.title.split(/\s+/).filter((w) => w.length > 3)).slice(0, 8);

  return (
    <Section id="learn" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />

        <div className="pro-lattice mt-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, idx) => (
            <div key={item.title} className="pro-lattice-cell flex flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="pro-mono text-[10px] font-bold text-mute">0{idx + 1}</span>
                <Icon name={item.icon} className="size-4 text-accent" aria-hidden="true" />
              </div>
              <div className="mt-5">
                <h3 className="rt-h text-base font-bold tracking-tight text-ink">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-mute">{item.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SkillMixChart
              eyebrow={bundle.skillMix.eyebrow}
              unitLabel={bundle.skillMix.unitLabel}
              tabs={bundle.skillMix.tabs}
              columns={bundle.skillMix.columns}
              colour={mixVar.colour}
              periodToggle={mixVar.periodToggle}
            />
          </div>
          <div className="lg:col-span-5">
            <KeywordCascade
              words={words.length >= 4 ? words : bundle.keywords}
              variant={cascadeVar.variant}
              split={cascadeVar.split}
              trigger={cascadeVar.trigger}
              order={cascadeVar.order}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. ElasticTopicPills + FlashcardReviewDeck interactive studio section. */
export function FeaturesPro3({ content, ctx }: FeaturesProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const pillVar = resolveVariant<{ pillShape: "rounded" | "sharp"; indicator: "slide" | "underline" }>(
    "widget_elastic-pills",
    ctx.variantConfig
  );
  const deckVar = resolveVariant<{ cardStyle: "bordered" | "inverted"; indicator: "dots" | "fraction" }>(
    "widget_flashcards",
    ctx.variantConfig
  );

  return (
    <Section id="learn" className="rt-tint border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ElasticTopicPills
              stages={bundle.elasticStages}
              pillShape={pillVar.pillShape}
              indicator={pillVar.indicator}
            />
          </div>
          <div className="lg:col-span-6">
            <FlashcardReviewDeck
              cards={bundle.flashcards}
              cardStyle={deckVar.cardStyle}
              indicator={deckVar.indicator}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Interactive Index Rows + Sticky Detail Inspector. */
export function FeaturesPro4({ content, ctx }: FeaturesProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const [selected, setSelected] = useState(0);
  const items = content.items;
  const active = items[selected] ?? items[0];
  const weights = [92, 86, 95, 88];
  const weight = weights[selected % weights.length];

  return (
    <Section id="learn" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />

        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="border-t border-hairline lg:col-span-7">
            {items.map((item, i) => {
              const isSelected = i === selected;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-pressed={isSelected}
                  className={`group flex w-full items-baseline gap-4 border-b border-hairline py-5 text-left transition-all duration-300 sm:gap-6 ${
                    isSelected ? "pl-3" : "hover:pl-3"
                  }`}
                >
                  <span
                    className="pro-mono shrink-0 text-xs font-bold"
                    style={{ color: isSelected ? "var(--accent-text, var(--accent))" : "var(--mute)" }}
                  >
                    0{i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`rt-h text-xl font-bold tracking-tight transition-colors sm:text-2xl ${
                        isSelected ? "text-ink" : "text-ink/80 group-hover:text-ink"
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mute sm:text-sm">{item.body}</p>
                  </div>
                  <ArrowRight
                    className={`size-4 shrink-0 transition-transform duration-300 ${
                      isSelected ? "translate-x-1 text-accent" : "text-mute group-hover:translate-x-1 group-hover:text-ink"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {active ? (
            <div className="lg:sticky lg:top-24 lg:col-span-5">
              <div className="rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card p-6 sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="pro-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: "var(--accent-text, var(--accent))" }}
                  >
                    {bundle.syllabusMeter.eyebrow} · 0{selected + 1}
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <Icon name={active.icon} className="size-4" aria-hidden="true" />
                  </span>
                </div>

                <h3 className="rt-h mt-4 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{active.title}</h3>

                <div className="mt-5 flex gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((seg) => (
                    <span
                      key={seg}
                      className="h-2 flex-1 rounded-full transition-colors duration-300"
                      style={{
                        backgroundColor: seg <= Math.round(weight / 20) ? "var(--accent)" : "var(--hairline)",
                      }}
                    />
                  ))}
                </div>

                <p className="pro-measure mt-5 text-sm leading-relaxed text-mute sm:text-base">{active.body}</p>

                <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4 text-xs">
                  <span className="pro-mono text-[11px] uppercase tracking-wider text-mute">
                    {bundle.trustLine}
                  </span>
                  <span className="pro-mono font-bold text-ink">{weight}% focus</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}
