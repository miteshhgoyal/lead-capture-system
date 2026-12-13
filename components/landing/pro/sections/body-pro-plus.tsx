"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section, initials } from "../../sections/ui";
import { ACCENT_TEXT, CARD, Kicker, Monogram, ProBandHeader, SECTION_Y, SocialRow, statText } from "./_shared";

type Features = SectionProps<"features">;
type Steps = SectionProps<"steps">;
type Mentor = SectionProps<"mentor">;
type Stats = SectionProps<"stats">;

const num = (i: number) => String(i + 1).padStart(2, "0");
const H3 = "rt-h font-semibold tracking-tight text-ink";
const H2 = "rt-h text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem]";

function Chip({ icon }: { icon: Features["content"]["items"][number]["icon"] }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
      <Icon name={icon} className="size-5" aria-hidden="true" />
    </span>
  );
}

/* ── Features 7-12 ─────────────────────────────────────────────────────────── */

/** 7. Vertical tab list with one large detail panel. */
export function FeaturesPro7({ content }: Features) {
  const [active, setActive] = useState(0);
  const item = content.items[active] ?? content.items[0];
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-5" role="tablist" aria-label={content.title}>
            {content.items.map((it, i) => (
              <button
                key={it.title}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={`flex min-h-[56px] items-center gap-4 rounded-xl border px-4 py-3 text-left text-sm font-semibold text-ink transition ${i === active ? "border-accent bg-accent/10" : "border-hairline bg-card hover:border-hairline-strong"}`}
              >
                <span className="tabular-nums text-mute">{num(i)}</span>
                {it.title}
              </button>
            ))}
          </div>
          <div className={`${CARD} flex min-h-[260px] flex-col justify-between gap-8 p-8 lg:col-span-7`} role="tabpanel">
            <Chip icon={item.icon} />
            <div>
              <h3 className={`${H3} text-xl sm:text-2xl`}>{item.title}</h3>
              <p className="pro-measure mt-3 text-base leading-relaxed text-mute">{item.body}</p>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 8. Centred heading over a row of tall numbered columns. */
export function FeaturesPro8({ content }: Features) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, i) => (
            <li key={item.title} className={`${CARD} flex flex-col gap-10 p-6`}>
              <span className="text-4xl font-medium tabular-nums" style={ACCENT_TEXT}>{num(i)}</span>
              <div>
                <h3 className={`${H3} text-base`}>{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 9. Full-width ledger: number, title and explanation on one line each. */
export function FeaturesPro9({ content }: Features) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 border-t border-hairline-strong">
          {content.items.map((item, i) => (
            <li key={item.title} className="grid grid-cols-1 gap-2 border-b border-hairline py-6 md:grid-cols-12 md:gap-6">
              <span className="text-sm tabular-nums text-mute md:col-span-1">{num(i)}</span>
              <h3 className={`${H3} text-lg md:col-span-4`}>{item.title}</h3>
              <p className="text-sm leading-relaxed text-mute md:col-span-7">{item.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

/** 10. Offset two-column cards. */
export function FeaturesPro10({ content }: Features) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 md:pb-8">
          {content.items.map((item, i) => (
            <div key={item.title} className={`${CARD} p-7 ${i % 2 ? "md:translate-y-8" : ""}`}>
              <Chip icon={item.icon} />
              <h3 className={`${H3} mt-5 text-lg`}>{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 11. Accent panel heading beside a compact icon list. */
export function FeaturesPro11({ content }: Features) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-[var(--radius-3xl,1.5rem)] bg-accent/10 p-7 sm:p-10 lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <ul className="flex flex-col justify-center gap-7 lg:col-span-7">
            {content.items.map((item) => (
              <li key={item.title} className="flex gap-5">
                <Chip icon={item.icon} />
                <div className="min-w-0">
                  <h3 className={`${H3} text-base`}>{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

/** 12. Lead card plus three supporting rows. */
export function FeaturesPro12({ content }: Features) {
  const [first, ...rest] = content.items;
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className={`${CARD} flex flex-col justify-between gap-12 p-8`}>
            <Chip icon={first.icon} />
            <div>
              <h3 className={`${H3} text-2xl`}>{first.title}</h3>
              <p className="pro-measure mt-3 text-base leading-relaxed text-mute">{first.body}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {rest.map((item) => (
              <div key={item.title} className={`${CARD} flex gap-4 p-5`}>
                <Chip icon={item.icon} />
                <div className="min-w-0">
                  <h3 className={`${H3} text-base`}>{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Steps 6-10 ────────────────────────────────────────────────────────────── */

/** 6. Horizontal rail with a marker per step. */
export function StepsPro6({ content }: Steps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol data-gsap-rail="x" className="relative mt-12 grid grid-cols-1 gap-8 border-l border-hairline-strong md:grid-cols-3 md:gap-6 md:border-l-0 md:border-t">
          {content.items.map((item, i) => (
            <li key={item.title} className="relative pl-6 md:pl-0 md:pt-8">
              <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-accent md:-top-[5px] md:left-0" aria-hidden="true" />
              <div className="text-xs font-semibold tabular-nums text-mute">{num(i)}</div>
              <h3 className={`${H3} mt-2 text-lg`}>{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 7. Stacked full-width bars with large numerals. */
export function StepsPro7({ content }: Steps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-10 space-y-3">
          {content.items.map((item, i) => (
            <li key={item.title} className={`${CARD} flex items-start gap-5 p-6 sm:items-center sm:gap-8 sm:px-8`}>
              <span className="text-3xl font-medium tabular-nums sm:text-4xl" style={ACCENT_TEXT}>{i + 1}</span>
              <div className="min-w-0 sm:grid sm:flex-1 sm:grid-cols-12 sm:items-center sm:gap-6">
                <h3 className={`${H3} text-base sm:col-span-5 sm:text-lg`}>{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-mute sm:col-span-7 sm:mt-0">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 8. Alternating sides around a centre line. */
export function StepsPro8({ content }: Steps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol data-gsap-rail="mid" className="relative mt-12 space-y-6 md:before:absolute md:before:inset-y-0 md:before:left-1/2 md:before:w-px md:before:bg-hairline-strong">
          {content.items.map((item, i) => (
            <li key={item.title} className={`relative md:w-1/2 ${i % 2 ? "md:ml-auto md:pl-10" : "md:pr-10 md:text-right"}`}>
              <span className={`absolute top-6 hidden size-2.5 rounded-full bg-accent md:block ${i % 2 ? "-left-[5px]" : "-right-[5px]"}`} aria-hidden="true" />
              <div className={`${CARD} p-6`}>
                <div className="text-xs font-semibold tabular-nums" style={ACCENT_TEXT}>Step {i + 1}</div>
                <h3 className={`${H3} mt-2 text-base`}>{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 9. Three joined panels with an arrow between them. */
export function StepsPro9({ content }: Steps) {
  return (
    <Section id="how" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="pro-lattice mt-10 grid-cols-1 md:grid-cols-3">
          {content.items.map((item, i) => (
            <li key={item.title} className="pro-lattice-cell p-7">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-mute">
                {num(i)}
                {i < content.items.length - 1 ? <ArrowRight className="size-4 rotate-90 md:rotate-0" aria-hidden="true" /> : <Check className="size-4 text-accent" aria-hidden="true" />}
              </div>
              <h3 className={`${H3} mt-8 text-lg`}>{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 10. Click through the steps one at a time. */
export function StepsPro10({ content }: Steps) {
  const [active, setActive] = useState(0);
  const item = content.items[active] ?? content.items[0];
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 flex gap-2" role="tablist" aria-label={content.title}>
          {content.items.map((it, i) => (
            <button
              key={it.title}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className="min-h-[44px] flex-1 text-left"
            >
              <span className={`block h-1 rounded-full ${i <= active ? "bg-accent" : "bg-hairline-strong"}`} />
              <span className="mt-2 block text-xs font-semibold text-mute">Step {i + 1}</span>
              <span className="sr-only">{it.title}</span>
            </button>
          ))}
        </div>
        <div className={`${CARD} mt-4 min-h-[170px] p-8`} role="tabpanel">
          <h3 className={`${H3} text-xl`}>{item.title}</h3>
          <p className="pro-measure mt-3 text-base leading-relaxed text-mute">{item.body}</p>
        </div>
      </Container>
    </Section>
  );
}

/* ── Mentor 5-8 ────────────────────────────────────────────────────────────── */

const bio = (p: Mentor) => p.ctx.mentorBio || p.content.body;

function Join({ label, className = "" }: { label: string; className?: string }) {
  return (
    <CtaButton className={`min-h-[46px] px-6 text-sm ${className}`.trim()}>
      {label} <ArrowRight className="size-4" aria-hidden="true" />
    </CtaButton>
  );
}

/** 5. Pull-quote treatment of the bio. */
export function MentorPro5(p: Mentor) {
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container size="md">
        <Kicker center>{p.content.badge}</Kicker>
        <blockquote className="rt-h mt-8 text-center text-xl font-medium leading-relaxed text-ink sm:text-2xl">{bio(p)}</blockquote>
        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <Monogram name={p.ctx.mentorName} className="size-12 text-sm" />
          <div>
            <h2 className="text-sm font-semibold text-ink">{p.ctx.mentorName}</h2>
            <p className="text-xs text-mute">{p.content.role}</p>
          </div>
          <Join label={p.content.ctaLabel} className="mt-3" />
          <SocialRow socialLinks={p.ctx.socialLinks} center />
        </div>
      </Container>
    </Section>
  );
}

/** 6. Profile card with a ruled fact column. */
export function MentorPro6(p: Mentor) {
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container size="lg">
        <div className={`${CARD} grid grid-cols-1 overflow-hidden md:grid-cols-12`}>
          <div className="flex flex-col items-center justify-center gap-4 border-b border-hairline bg-accent/10 p-8 text-center md:col-span-4 md:border-b-0 md:border-r">
            <span aria-hidden="true" className="flex size-24 items-center justify-center rounded-full bg-card text-2xl font-semibold text-ink">
              {initials(p.ctx.mentorName)}
            </span>
            <p className="text-sm text-mute">{p.content.role}</p>
          </div>
          <div className="min-w-0 space-y-5 p-8 md:col-span-8 md:p-10">
            <Kicker>{p.content.badge}</Kicker>
            <h2 className={H2}>{p.ctx.mentorName}</h2>
            <p className="pro-measure text-base leading-relaxed text-mute">{bio(p)}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Join label={p.content.ctaLabel} />
              <SocialRow socialLinks={p.ctx.socialLinks} />
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 7. Wide name rule, then bio in two columns with the action. */
export function MentorPro7(p: Mentor) {
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline-strong pb-5">
          <h2 className={H2}>{p.content.title}</h2>
          <p className="text-sm text-mute">
            {p.ctx.mentorName} · {p.content.role}
          </p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <p className="text-lg leading-relaxed text-ink lg:col-span-7">{bio(p)}</p>
          <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:col-start-9">
            <Join label={p.content.ctaLabel} />
            <SocialRow socialLinks={p.ctx.socialLinks} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 8. Compact host strip. */
export function MentorPro8(p: Mentor) {
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container size="lg">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
          <Monogram name={p.ctx.mentorName} className="size-20 text-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={ACCENT_TEXT}>{p.content.badge}</p>
            <h2 className="rt-h mt-2 text-xl font-semibold tracking-tight text-ink">{p.ctx.mentorName}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mute">{bio(p)}</p>
          </div>
          <div className="shrink-0">
            <Join label={p.content.ctaLabel} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Stats 5-8 ─────────────────────────────────────────────────────────────── */

const VALUE = "rt-h break-words text-2xl font-semibold tracking-tight text-ink sm:text-[2rem]";

/** 5. Separate cards. */
export function StatsPro5({ content }: Stats) {
  return (
    <Section id="stats" className="py-10 lg:py-14">
      <Container>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {content.items.map((item) => (
            <div key={item.label} className={`${CARD} min-w-0 p-6 text-center`}>
              <div className={VALUE}>{statText(item)}</div>
              <div className="mt-2 text-sm text-mute">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 6. Intro line beside a 2x2 of figures. */
export function StatsPro6({ content, ctx }: Stats) {
  return (
    <Section id="stats" className={SECTION_Y}>
      <Container size="lg">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <p className="rt-h text-xl font-medium leading-snug text-ink lg:col-span-5">The session at a glance, hosted by {ctx.mentorName}.</p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:col-span-7">
            {content.items.map((item) => (
              <div key={item.label} className="min-w-0 border-l-2 border-accent/40 pl-4">
                <dd className={VALUE}>{statText(item)}</dd>
                <dt className="mt-1 text-sm text-mute">{item.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </Section>
  );
}

/** 7. Ruled rows. */
export function StatsPro7({ content }: Stats) {
  return (
    <Section id="stats" className="py-8 lg:py-12">
      <Container size="md">
        <dl className="border-t border-hairline">
          {content.items.map((item) => (
            <div key={item.label} className="flex items-baseline justify-between gap-6 border-b border-hairline py-4">
              <dt className="text-sm text-mute">{item.label}</dt>
              <dd className="rt-h min-w-0 text-right text-xl font-semibold text-ink">{statText(item)}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}

/** 8. Single rounded accent band. */
export function StatsPro8({ content }: Stats) {
  return (
    <Section id="stats" className="py-10">
      <Container>
        <div className="grid grid-cols-2 gap-6 rounded-[var(--radius-3xl,1.5rem)] bg-accent/10 p-7 sm:p-9 lg:grid-cols-4">
          {content.items.map((item) => (
            <div key={item.label} className="min-w-0">
              <div className={VALUE}>{statText(item)}</div>
              <div className="mt-1 text-sm text-mute">{item.label}</div>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
