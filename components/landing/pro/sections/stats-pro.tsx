"use client";

import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { RollingDigits } from "../primitives/RollingDigits";
import { CARD, SECTION_Y, statText } from "./_shared";

type StatsProps = SectionProps<"stats">;

const VALUE = "rt-h break-words text-2xl font-semibold tracking-tight text-ink sm:text-[2rem]";

/** 1. 2x2 lattice on narrow screens, one row on wide ones. */
export function StatsPro1({ content }: StatsProps) {
  return (
    <Section id="stats" className={`border-t border-hairline py-12 lg:py-16`}>
      <Container>
        <div className="pro-lattice grid-cols-2 lg:grid-cols-4">
          {content.items.map((item) => (
            <div key={item.label} className="pro-lattice-cell p-6 sm:p-7">
              <div className={VALUE}>{statText(item)}</div>
              <div className="mt-2 text-sm text-mute">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 2. Quiet fact strip. */
export function StatsPro2({ content }: StatsProps) {
  return (
    <Section id="stats" className="border-y border-hairline bg-card/70 py-10">
      <Container>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 sm:gap-6 sm:divide-x sm:divide-hairline">
          {content.items.map((item) => (
            <div key={item.label} className="text-center sm:px-4">
              <div className={VALUE}>
                <RollingDigits value={statText(item)} />
              </div>
              <div className="mt-1 text-xs text-mute sm:text-sm">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. Numerals sitting under an ink rule. */
export function StatsPro3({ content }: StatsProps) {
  return (
    <Section id="stats" className={`rt-tint ${SECTION_Y}`}>
      <Container>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {content.items.map((item) => (
            <div key={item.label} className="border-t border-ink/30 pt-5">
              <div className={VALUE}>{statText(item)}</div>
              <div className="mt-2 max-w-[22ch] text-sm leading-relaxed text-mute">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 4. Label-first ledger inside one card. */
export function StatsPro4({ content }: StatsProps) {
  return (
    <Section id="stats" className="border-t border-hairline py-12 lg:py-16">
      <Container size="md">
        <dl className={`${CARD} divide-y divide-hairline px-6 sm:px-8`}>
          {content.items.map((item) => (
            <div key={item.label} className="flex items-baseline justify-between gap-6 py-4">
              <dt className="text-sm text-mute">{item.label}</dt>
              <dd className="rt-h text-right text-lg font-semibold tabular-nums tracking-tight text-ink sm:text-xl">{statText(item)}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}
