"use client";

/** Later section kinds: topic strip, audience fit, outcomes, before/after and agenda. */

import { useState, Fragment } from "react";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import type { SectionProps } from "../../sections/types";
import { Container, Section } from "../../sections/ui";
import { ACCENT_TEXT, CARD, Kicker, ProBandHeader, SECTION_Y } from "./_shared";

type Topics = SectionProps<"topics">;
type Audience = SectionProps<"audience">;
type Outcomes = SectionProps<"outcomes">;
type Compare = SectionProps<"compare">;
type Agenda = SectionProps<"agenda">;

const H3 = "rt-h font-semibold tracking-tight text-ink";
const num = (i: number) => String(i + 1).padStart(2, "0");

/* ── Topic strips ──────────────────────────────────────────────────────────── */

/** 1. Pills under a small label. */
export function TopicsPro1({ content }: Topics) {
  return (
    <Section id="topics" className="border-t border-hairline py-10">
      <Container size="lg" className="text-center">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-mute">{content.title}</h2>
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {content.items.map((t) => (
            <li key={t} className="rounded-full border border-hairline bg-card px-4 py-2 text-sm text-ink">{t}</li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 2. Slow moving line that pauses on hover and stays still with reduced motion. */
export function TopicsPro2({ content }: Topics) {
  return (
    <Section id="topics" className="border-y border-hairline py-6">
      <h2 className="sr-only">{content.title}</h2>
      <div className="pro-strip overflow-hidden">
        <div className="pro-strip-track flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0">
              {content.items.map((t) => (
                <li key={t} className="flex items-center gap-8 whitespace-nowrap pl-8 text-base font-medium text-ink">
                  {t}
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </Section>
  );
}

/** 3. Numbered grid. */
export function TopicsPro3({ content }: Topics) {
  return (
    <Section id="topics" className="border-t border-hairline py-12">
      <Container>
        <h2 className={`${H3} text-lg`}>{content.title}</h2>
        <ol className="pro-lattice mt-5 grid-cols-2 lg:grid-cols-4">
          {content.items.map((t, i) => (
            <li key={t} className="pro-lattice-cell flex gap-3 p-4 text-sm text-ink">
              <span className="tabular-nums text-mute">{num(i)}</span>
              <span className="min-w-0">{t}</span>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 4. A single running sentence of topics. */
export function TopicsPro4({ content }: Topics) {
  return (
    <Section id="topics" className="border-t border-hairline py-12">
      <Container size="md" className="text-center">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em]" style={ACCENT_TEXT}>{content.title}</h2>
        <p className="rt-h mt-4 text-lg font-medium leading-relaxed text-ink sm:text-xl">
          {content.items.map((t, i) => (
            <Fragment key={t}>
              <span className="whitespace-nowrap">
                {t}
                {i < content.items.length - 1 ? <span className="pl-2 text-mute" aria-hidden="true">/</span> : null}
              </span>{" "}
            </Fragment>
          ))}
        </p>
      </Container>
    </Section>
  );
}

/* ── Audience fit ──────────────────────────────────────────────────────────── */

function FitList({ items, good }: { items: string[]; good: boolean }) {
  const Mark = good ? Check : Minus;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-relaxed text-ink">
          <Mark className={`mt-0.5 size-4 shrink-0 ${good ? "text-accent" : "text-mute"}`} aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** 1. Two cards side by side. */
export function AudiencePro1({ content }: Audience) {
  return (
    <Section id="for-you" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className={`${CARD} p-7`}>
            <h3 className={`${H3} mb-5 text-base`}>{content.fitLabel}</h3>
            <FitList items={content.fit} good />
          </div>
          <div className="rounded-[var(--radius-2xl,1rem)] border border-dashed border-hairline-strong p-7">
            <h3 className={`${H3} mb-5 text-base`}>{content.notFitLabel}</h3>
            <FitList items={content.notFit} good={false} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 2. Heading column, then both lists stacked with rules. */
export function AudiencePro2({ content }: Audience) {
  return (
    <Section id="for-you" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <ProBandHeader align="left" className="lg:col-span-4" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          <div className="lg:col-span-8">
            {([[content.fitLabel, content.fit, true], [content.notFitLabel, content.notFit, false]] as const).map(([label, items, good]) => (
              <div key={label} className="grid grid-cols-1 gap-4 border-t border-hairline py-7 sm:grid-cols-12">
                <h3 className={`${H3} text-base sm:col-span-4`}>{label}</h3>
                <div className="sm:col-span-8">
                  <FitList items={[...items]} good={good} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Toggle between the two answers. */
export function AudiencePro3({ content }: Audience) {
  const [good, setGood] = useState(true);
  return (
    <Section id="for-you" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {([[content.fitLabel, true], [content.notFitLabel, false]] as const).map(([label, value]) => (
            <button
              key={label}
              type="button"
              aria-pressed={good === value}
              onClick={() => setGood(value)}
              className={`min-h-[44px] rounded-full border px-5 text-sm font-semibold text-ink ${good === value ? "border-accent bg-accent/10" : "border-hairline"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={`${CARD} mt-5 min-h-[190px] p-7 sm:p-9`}>
          <FitList items={good ? content.fit : content.notFit} good={good} />
        </div>
      </Container>
    </Section>
  );
}

/** 4. Fit cards in a grid, the exclusions as one quiet line each. */
export function AudiencePro4({ content }: Audience) {
  return (
    <Section id="for-you" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {content.fit.map((item) => (
            <li key={item} className={`${CARD} p-5`}>
              <Check className="size-5 text-accent" aria-hidden="true" />
              <p className="mt-5 text-sm leading-relaxed text-ink">{item}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 rounded-[var(--radius-2xl,1rem)] bg-bg-alt/70 p-6">
          <h3 className={`${H3} mb-4 text-sm`}>{content.notFitLabel}</h3>
          <div className="[&>ul]:grid [&>ul]:grid-cols-1 [&>ul]:gap-3 [&>ul]:space-y-0 sm:[&>ul]:grid-cols-2">
            <FitList items={content.notFit} good={false} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Outcomes ──────────────────────────────────────────────────────────────── */

type Item = Outcomes["content"]["items"][number];
const Glyph = ({ item, className = "size-5" }: { item: Item; className?: string }) => (
  <Icon name={item.icon} className={`${className} shrink-0 text-accent`} aria-hidden="true" />
);

/** 1. Three-column card grid. */
export function OutcomesPro1({ content }: Outcomes) {
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {content.items.map((item, i) => (
            <li key={item.title} className={`${CARD} p-6 ${content.items.length === 4 ? "lg:col-span-3" : i < content.items.length - (content.items.length % 3) ? "lg:col-span-2" : "lg:col-span-3"}`}>
              <Glyph item={item} />
              <h3 className={`${H3} mt-4 text-base`}>{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 2. Two-column list without cards. */
export function OutcomesPro2({ content }: Outcomes) {
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {content.items.map((item) => (
            <li key={item.title} className="flex gap-4 border-t border-hairline py-6">
              <Glyph item={item} />
              <div className="min-w-0">
                <h3 className={`${H3} text-base`}>{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 3. Sticky heading with a numbered stack. */
export function OutcomesPro3({ content }: Outcomes) {
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" className="lg:sticky lg:top-24" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <ol className="space-y-3 lg:col-span-7">
            {content.items.map((item, i) => (
              <li key={item.title} className={`${CARD} flex gap-5 p-5`}>
                <span className="text-sm font-semibold tabular-nums" style={ACCENT_TEXT}>{num(i)}</span>
                <div className="min-w-0">
                  <h3 className={`${H3} text-base`}>{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/** 4. Joined tiles with centred icons. */
export function OutcomesPro4({ content }: Outcomes) {
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 flex flex-wrap justify-center gap-px overflow-hidden">
          {content.items.map((item) => (
            <li key={item.title} className="flex w-full flex-col items-center p-6 text-center sm:w-1/2 lg:w-1/3">
              <span className="flex size-12 items-center justify-center rounded-full bg-accent/10">
                <Glyph item={item} />
              </span>
              <h3 className={`${H3} mt-4 text-base`}>{item.title}</h3>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 5. Expandable rows. */
export function OutcomesPro5({ content }: Outcomes) {
  const [open, setOpen] = useState(0);
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-8 border-t border-hairline">
          {content.items.map((item, i) => (
            <div key={item.title} className="border-b border-hairline">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex min-h-[60px] w-full items-center gap-4 py-3 text-left">
                <Glyph item={item} />
                <span className="min-w-0 flex-1 text-base font-semibold text-ink">{item.title}</span>
                {open === i ? <Minus className="size-4 text-mute" aria-hidden="true" /> : <Plus className="size-4 text-mute" aria-hidden="true" />}
              </button>
              {open === i ? <p className="pb-5 pl-9 text-sm leading-relaxed text-mute">{item.body}</p> : null}
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/* ── Before / after ────────────────────────────────────────────────────────── */

/** 1. Comparison table that stacks on phones. */
export function ComparePro1({ content }: Compare) {
  return (
    <Section id="compare" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className={`${CARD} mt-10 overflow-hidden`}>
          <div className="hidden grid-cols-3 border-b border-hairline bg-bg-alt/60 text-sm font-semibold text-ink sm:grid">
            <span className="p-4" />
            <span className="p-4 text-mute">{content.beforeLabel}</span>
            <span className="p-4" style={ACCENT_TEXT}>{content.afterLabel}</span>
          </div>
          {content.rows.map((row) => (
            <div key={row.topic} className="grid grid-cols-1 border-b border-hairline text-sm last:border-b-0 sm:grid-cols-3">
              <span className="px-4 pt-4 font-semibold text-ink sm:py-4">{row.topic}</span>
              <span className="px-4 py-1 text-mute sm:py-4">
                <span className="sm:sr-only">{content.beforeLabel}: </span>
                {row.before}
              </span>
              <span className="px-4 pb-4 text-ink sm:py-4">
                <span className="text-mute sm:sr-only">{content.afterLabel}: </span>
                {row.after}
              </span>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 2. Two facing columns. */
export function ComparePro2({ content }: Compare) {
  return (
    <Section id="compare" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {([[content.beforeLabel, "before"], [content.afterLabel, "after"]] as const).map(([label, side]) => (
            <div key={side} className={side === "after" ? "rounded-[var(--radius-2xl,1rem)] border border-accent/40 bg-accent/10 p-7" : `${CARD} p-7`}>
              <h3 className={`${H3} text-base`}>{label}</h3>
              <dl className="mt-4 divide-y divide-hairline">
                {content.rows.map((row) => (
                  <div key={row.topic} className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-mute">{row.topic}</dt>
                    <dd className="mt-1 text-sm text-ink">{row[side]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 3. One card per topic showing the change. */
export function ComparePro3({ content }: Compare) {
  return (
    <Section id="compare" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.rows.map((row) => (
            <li key={row.topic} className={`${CARD} flex flex-col gap-4 p-6`}>
              <h3 className={`${H3} text-base`}>{row.topic}</h3>
              <p className="text-sm text-mute">
                <span className="mb-1 block text-xs">{content.beforeLabel}</span>
                <span className="line-through decoration-hairline-strong">{row.before}</span>
              </p>
              <p className="border-t border-hairline pt-4 text-sm text-ink">
                <span className="mb-1 block text-xs" style={ACCENT_TEXT}>{content.afterLabel}</span>
                {row.after}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 4. Ruled rows with an arrow from old habit to new. */
export function ComparePro4({ content }: Compare) {
  return (
    <Section id="compare" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-8 border-t border-hairline">
          {content.rows.map((row) => (
            <li key={row.topic} className="border-b border-hairline py-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-mute">{row.topic}</h3>
              <div className="mt-2 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:gap-4">
                <span className="text-mute sm:flex-1">{row.before}</span>
                <ArrowRight className="size-4 shrink-0 rotate-90 text-accent sm:rotate-0" aria-hidden="true" />
                <span className="font-semibold text-ink sm:flex-1">{row.after}</span>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/* ── Agenda ────────────────────────────────────────────────────────────────── */

/** 1. Schedule table. */
export function AgendaPro1({ content }: Agenda) {
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className={`${CARD} mt-10 divide-y divide-hairline`}>
          {content.items.map((item) => (
            <li key={item.title} className="grid grid-cols-1 gap-1 p-5 sm:grid-cols-12 sm:items-baseline sm:gap-5 sm:px-7">
              <span className="text-xs font-semibold uppercase tracking-wider sm:col-span-2" style={ACCENT_TEXT}>{item.label}</span>
              <h3 className={`${H3} text-base sm:col-span-4`}>{item.title}</h3>
              <p className="text-sm text-mute sm:col-span-6">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 2. Vertical line with a marker per part. */
export function AgendaPro2({ content }: Agenda) {
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <ProBandHeader align="left" className="lg:col-span-5" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          <ol data-gsap-rail="y" className="relative border-l border-hairline-strong lg:col-span-7">
            {content.items.map((item) => (
              <li key={item.title} className="relative pb-8 pl-7 last:pb-0">
                <span className="absolute -left-[5px] top-1 size-2.5 rounded-full bg-accent" aria-hidden="true" />
                <span className="text-xs font-semibold text-mute">{item.label}</span>
                <h3 className={`${H3} mt-1 text-lg`}>{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mute">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/** 3. Four equal columns under a top rule. */
export function AgendaPro3({ content }: Agenda) {
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item) => (
            <li key={item.title} className="border-t-2 border-accent/50 pt-5">
              <span className="text-xs font-semibold text-mute">{item.label}</span>
              <h3 className={`${H3} mt-2 text-base`}>{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 4. Pick a part to read about it. */
export function AgendaPro4({ content }: Agenda) {
  const [active, setActive] = useState(0);
  const item = content.items[active] ?? content.items[0];
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label={content.title}>
          {content.items.map((it, i) => (
            <button
              key={it.title}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`min-h-[64px] rounded-xl border px-3 py-2 text-left ${i === active ? "border-accent bg-accent/10" : "border-hairline bg-card"}`}
            >
              <span className="block text-xs text-mute">{it.label}</span>
              <span className="mt-0.5 block text-sm font-semibold text-ink">{it.title}</span>
            </button>
          ))}
        </div>
        <div className={`${CARD} mt-3 min-h-[120px] p-7`} role="tabpanel">
          <h3 className={`${H3} text-lg`}>{item.title}</h3>
          <p className="mt-2 text-base leading-relaxed text-mute">{item.body}</p>
        </div>
      </Container>
    </Section>
  );
}

/** 5. Centred minimal list. */
export function AgendaPro5({ content }: Agenda) {
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container size="md" className="text-center">
        <Kicker center>{content.eyebrow}</Kicker>
        <h2 className="rt-h mt-4 text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem]">{content.title}</h2>
        <ol className="mt-10 space-y-8">
          {content.items.map((item) => (
            <li key={item.title}>
              <span className="text-xs font-semibold uppercase tracking-wider" style={ACCENT_TEXT}>{item.label}</span>
              <h3 className={`${H3} mt-2 text-lg`}>{item.title}</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
