"use client";

import { Reveal } from "../motion/Reveal";
import { StatValue, staticValue } from "./kit";
import { Container, Section } from "./ui";
import type { SectionProps } from "./types";

type StatsProps = SectionProps<"stats">;

/** Variant 4: no boxes. Large gradient figures separated by hairlines. */
export function Stats4({ content }: StatsProps) {
  return (
    <Section id="stats" className="py-14 lg:py-20">
      <Container>
        <div className="grid grid-cols-2 gap-y-10 md:grid-cols-4 md:divide-x md:divide-hairline">
          {content.items.map((item, i) => (
            <Reveal key={item.label} index={i} className="px-3 text-center md:px-8">
              <div className="rt-gradient-text text-4xl font-semibold tracking-tight sm:text-5xl">
                <StatValue item={item} />
              </div>
              <div className="mt-2 text-xs font-medium text-mute sm:text-sm">{item.label}</div>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Variant 5: tiles with an accent bar beside the figure. */
export function Stats5({ content }: StatsProps) {
  return (
    <Section id="stats" className="py-14 lg:py-20">
      <Container>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, i) => (
            <Reveal key={item.label} index={i} className="rt-lift flex items-center gap-4 rounded-3xl border border-hairline bg-card/80 p-5 shadow-sm backdrop-blur-sm">
              <span aria-hidden className="h-10 w-1 shrink-0 rounded-full bg-accent/60" />
              <div className="min-w-0">
                <div className="break-words text-2xl font-semibold text-ink sm:text-3xl">
                  <StatValue item={item} />
                </div>
                <div className="text-xs font-medium text-mute">{item.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Variant 6: spotlight tiles with the figure over its label. */
export function Stats6({ content }: StatsProps) {
  return (
    <Section id="stats" className="rt-tint py-14 lg:py-20">
      <Container>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {content.items.map((item, i) => (
            <Reveal key={item.label} index={i} spot className="overflow-hidden rounded-3xl border border-hairline bg-card p-5 shadow-sm sm:p-6">
              <div className="text-2xl font-semibold text-ink sm:text-4xl">
                <StatValue item={item} />
              </div>
              <div className="mt-1 text-xs font-medium text-mute sm:text-sm">{item.label}</div>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Variant 7: one hero figure on a brand card, the rest as a ruled list. */
export function Stats7({ content }: StatsProps) {
  const [lead, ...rest] = content.items;
  return (
    <Section id="stats" className="py-14 lg:py-20">
      <Container>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
          {lead ? (
            <Reveal className="rounded-3xl bg-gradient-to-br from-accent to-accent-2 p-8 text-accent-ink shadow-xl shadow-accent/20 lg:col-span-5 lg:p-10">
              <div className="text-5xl font-semibold tracking-tight sm:text-6xl">
                <StatValue item={lead} />
              </div>
              <div className="mt-2 text-sm font-medium opacity-90">{lead.label}</div>
            </Reveal>
          ) : null}
          <div className="divide-y divide-hairline rounded-3xl border border-hairline bg-card shadow-sm lg:col-span-7">
            {rest.map((item, i) => (
              <Reveal key={item.label} index={i} className="flex items-baseline justify-between gap-4 px-6 py-5 sm:px-8">
                <span className="text-sm font-medium text-mute">{item.label}</span>
                <span className="text-2xl font-semibold text-ink sm:text-3xl">
                  <StatValue item={item} />
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** Variant 8: large figures in a centred, wrapping row of pills. */
export function Stats8({ content }: StatsProps) {
  return (
    <Section id="stats" className="py-10">
      <Container>
        <div className="flex flex-wrap justify-center gap-3">
          {content.items.map((item) => (
            <div key={item.label} className="flex items-baseline gap-3 rounded-full border border-hairline bg-card px-6 py-3.5">
              <span className="text-2xl font-semibold text-accent">{staticValue(item)}</span>
              <span className="text-sm font-medium text-mute">{item.label}</span>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** Variant 9: a terminal-style panel with window dots and monospaced figures. */
export function Stats9({ content }: StatsProps) {
  return (
    <Section id="stats" className="py-14 lg:py-20">
      <Container size="lg">
        <Reveal className="overflow-hidden rounded-3xl border border-hairline bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-hairline bg-bg-alt/70 px-5 py-3">
            <span className="flex gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-down/70" />
              <span className="size-2.5 rounded-full bg-accent/60" />
              <span className="size-2.5 rounded-full bg-up/70" />
            </span>
          </div>
          <div className="grid grid-cols-2 divide-hairline md:grid-cols-4 md:divide-x">
            {content.items.map((item, i) => (
              <div key={item.label} className={`p-6 sm:p-7 ${i >= 2 ? "border-t border-hairline md:border-t-0" : ""}`}>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-mute">{item.label}</div>
                <div className="mt-2 flex items-baseline gap-2 font-mono text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                  <StatValue item={item} />
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
