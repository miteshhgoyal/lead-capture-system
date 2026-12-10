"use client";

import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { RollingDigits } from "../primitives/RollingDigits";
import { DisciplineCurveCard } from "../widgets/DisciplineCurveCard";

type StatsProps = SectionProps<"stats">;

/** Interactive session progression curve paired with format facts (no fake enrollment numbers). */
export function StatsPro1({ content }: StatsProps) {
  return (
    <Section id="stats" className="py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <DisciplineCurveCard />
          </div>
          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            {content.items.map((item) => (
              <div key={item.label} className="rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5">
                <div className="text-2xl font-extrabold tabular-nums text-ink sm:text-3xl">
                  {item.text ?? `${item.end ?? ""}${item.suffix ?? ""}`}
                </div>
                <div className="mt-1 text-xs font-medium text-mute">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Restrained editorial fact strip with crisp vertical hairline dividers. */
export function StatsPro2({ content }: StatsProps) {
  return (
    <Section id="stats" className="border-y border-hairline bg-card/70 py-10">
      <Container>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:divide-x sm:divide-hairline">
          {content.items.map((item) => (
            <div key={item.label} className="sm:pl-6 first:sm:pl-0">
              <div className="rt-h text-2xl font-extrabold tabular-nums text-ink sm:text-3xl">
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
