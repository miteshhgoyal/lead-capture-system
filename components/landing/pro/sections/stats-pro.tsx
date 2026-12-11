"use client";

import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { resolveVariant } from "@/lib/page-builder/variants";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { RollingDigits } from "../primitives/RollingDigits";
import { DisciplineCurveCard } from "../widgets/DisciplineCurveCard";

type StatsProps = SectionProps<"stats">;

/** 1. Interactive progression curve paired with 1px hairline lattice facts. */
export function StatsPro1({ content, ctx }: StatsProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  const curveVar = resolveVariant<{ window: "1H" | "4H" | "1D"; gridLines: boolean }>(
    "widget_discipline-curve",
    ctx.variantConfig
  );

  return (
    <Section id="stats" className="border-t border-hairline py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <DisciplineCurveCard
              milestones={bundle.disciplineCurve.milestones}
              eyebrow={bundle.disciplineCurve.eyebrow}
              ariaLabel={bundle.disciplineCurve.ariaLabel}
              window={curveVar.window}
              gridLines={curveVar.gridLines}
            />
          </div>
          <div className="pro-lattice grid-cols-2 lg:col-span-6">
            {content.items.map((item, i) => (
              <div key={item.label} className="pro-lattice-cell p-6">
                <span className="pro-mono text-[10px] font-bold text-mute">0{i + 1}</span>
                <div className="rt-h mt-3 text-3xl font-extrabold tabular-nums tracking-tight text-ink sm:text-4xl">
                  {item.text ?? `${item.end ?? ""}${item.suffix ?? ""}`}
                </div>
                <div className="mt-1.5 text-xs font-medium text-mute">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Restrained editorial fact strip with crisp vertical hairline dividers. */
export function StatsPro2({ content }: StatsProps) {
  return (
    <Section id="stats" className="border-y border-hairline bg-card/70 py-10 sm:py-12">
      <Container>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:divide-x sm:divide-hairline">
          {content.items.map((item) => (
            <div key={item.label} className="sm:pl-6 first:sm:pl-0">
              <div className="rt-h text-3xl font-extrabold tabular-nums tracking-tight text-ink sm:text-4xl">
                <RollingDigits value={item.text ?? `${item.end ?? ""}${item.suffix ?? ""}`} />
              </div>
              <div className="mt-1 text-xs font-medium text-mute">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. Oversized Editorial Numeral Strip. */
export function StatsPro3({ content, ctx }: StatsProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);

  return (
    <Section id="stats" className="rt-tint border-t border-hairline py-16 lg:py-20">
      <Container>
        <div className="pro-mono mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
          <span>{bundle.disciplineCurve.eyebrow}</span>
          <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-2 gap-y-8 border-t border-ink/20 pt-8 md:grid-cols-4 md:divide-x md:divide-hairline">
          {content.items.map((item) => (
            <div key={item.label} className="pr-4 md:px-6 first:md:pl-0">
              <div className="rt-h text-4xl font-bold tabular-nums tracking-[-0.04em] text-ink sm:text-5xl lg:text-[54px] lg:leading-none">
                {item.text ?? `${item.end ?? ""}${item.suffix ?? ""}`}
              </div>
              <div className="mt-2.5 max-w-[18ch] text-xs leading-relaxed text-mute sm:text-sm">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
