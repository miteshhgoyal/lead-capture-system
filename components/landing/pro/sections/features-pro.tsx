"use client";

import { Icon } from "@/components/ui/icons";
import type { SectionProps } from "../../sections/types";
import { Container, Section, SectionHeader } from "../../sections/ui";
import { ElasticTopicPills } from "../widgets/ElasticTopicPills";
import { FlashcardReviewDeck } from "../widgets/FlashcardReviewDeck";
import { KeywordCascade } from "../widgets/KeywordCascade";
import { SkillMixChart } from "../widgets/SkillMixChart";
import { SyllabusCoverageMeter } from "../widgets/SyllabusCoverageMeter";

type FeaturesProps = SectionProps<"features">;

/** SyllabusCoverageMeter paired with concise curriculum pillars. */
export function FeaturesPro1({ content }: FeaturesProps) {
  const slices = content.items.slice(0, 4).map((item, idx) => ({
    id: `f-${idx}`,
    name: item.title.split(" ").slice(0, 2).join(" "),
    percent: [35, 30, 20, 15][idx] ?? 25,
    summary: item.body,
  }));

  return (
    <Section id="learn" className="rt-tint py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-5">
            <SectionHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            <SyllabusCoverageMeter slices={slices} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {content.items.map((item, i) => (
              <div key={item.title} className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <Icon name={item.icon} className="size-5" aria-hidden="true" />
                  </span>
                  <span className="pro-mono text-[11px] font-bold text-mute">0{i + 1}</span>
                </div>
                <h3 className="rt-h mt-4 text-lg font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** SkillMixChart + KeywordCascade breakdown: horizontal 4-column top cards + 6/6 interactive lower studio. */
export function FeaturesPro2({ content }: FeaturesProps) {
  const words = content.items.flatMap((i) => i.title.split(/\s+/).filter((w) => w.length > 3)).slice(0, 8);

  return (
    <Section id="learn" className="py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, idx) => (
            <div key={item.title} className="rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card p-4">
              <span className="pro-mono text-[10px] font-bold text-mute">0{idx + 1}</span>
              <h3 className="rt-h mt-1 text-sm font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-mute">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SkillMixChart />
          </div>
          <div className="lg:col-span-5">
            <KeywordCascade words={words.length >= 4 ? words : undefined} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** ElasticTopicPills + FlashcardReviewDeck interactive learning studio section. */
export function FeaturesPro3({ content }: FeaturesProps) {
  return (
    <Section id="learn" className="rt-tint py-16 lg:py-24">
      <Container>
        <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ElasticTopicPills />
          </div>
          <div className="lg:col-span-6">
            <FlashcardReviewDeck />
          </div>
        </div>
      </Container>
    </Section>
  );
}
