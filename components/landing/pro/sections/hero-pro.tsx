"use client";

import { ArrowDown } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { Reveal } from "../../motion/Reveal";
import type { SectionProps } from "../../sections/types";
import { CtaButton, HeroForm } from "../../sections/ui";
import { HeroHeadline } from "../headlines/HeroHeadline";
import { ACCENT_TEXT, CARD, Monogram } from "./_shared";

type HeroProps = SectionProps<"hero">;

const SHELL = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const SECTION = "relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24";

export function Badge({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-card/80 px-3 py-1.5 text-xs font-medium text-mute">
      <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
      {text}
    </span>
  );
}

export function Headline({ content, ctx }: HeroProps) {
  return (
    <HeroHeadline
      treatment={ctx.headlineTreatment}
      headline={content.headline}
      archetype={ctx.archetype}
      variantConfig={ctx.variantConfig}
    />
  );
}

export function Lead({ text, className = "" }: { text: string; className?: string }) {
  return <p className={`pro-measure text-base leading-relaxed text-mute sm:text-[1.0625rem] ${className}`.trim()}>{text}</p>;
}

export function Jump({ label }: { label: string }) {
  return (
    <div className="lg:hidden">
      <CtaButton className="min-h-[48px] w-full px-6 text-sm">
        {label} <ArrowDown className="size-4" aria-hidden="true" />
      </CtaButton>
    </div>
  );
}

export function IconChip({ name }: { name: HeroProps["content"]["highlights"][number]["icon"] }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
      <Icon name={name} className="size-4" aria-hidden="true" />
    </span>
  );
}

function FormColumn({ ctx, className = "" }: { ctx: HeroProps["ctx"]; className?: string }) {
  return (
    <div className={`lg:sticky lg:top-24 ${className}`.trim()}>
      <HeroForm ctx={ctx} />
    </div>
  );
}

/** 1. Split: copy with a 2x2 highlight grid, form on the right. */
export function HeroPro1({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`}>
        <div className="space-y-6 lg:col-span-7">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <ul className="grid grid-cols-1 gap-x-8 gap-y-5 border-t border-hairline pt-6 sm:grid-cols-2">
            {content.highlights.map((h) => (
              <li key={h.title} className="flex gap-3">
                <IconChip name={h.icon} />
                <div>
                  <div className="text-sm font-semibold text-ink">{h.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-mute">{h.body}</div>
                </div>
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <FormColumn ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 2. Mirrored: form first, ruled highlight rows beside it. */
export function HeroPro2({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`}>
        <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <ul className="border-t border-hairline">
            {content.highlights.map((h) => (
              <li key={h.title} className="grid grid-cols-1 gap-1 border-b border-hairline py-4 sm:grid-cols-12 sm:gap-4">
                <span className="text-sm font-semibold text-ink sm:col-span-5">{h.title}</span>
                <span className="text-sm text-mute sm:col-span-7">{h.body}</span>
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <FormColumn ctx={ctx} className="order-2 lg:order-1 lg:col-span-5" />
      </div>
    </section>
  );
}

/** 3. Centred headline, highlight lattice, then the form. */
export function HeroPro3({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
        </div>
        <div className="mx-auto mt-10 max-w-xl">
          <HeroForm ctx={ctx} />
        </div>
        <ul className="pro-lattice mx-auto mt-10 max-w-5xl grid-cols-2 lg:grid-cols-4">
          {content.highlights.map((h) => (
            <li key={h.title} className="pro-lattice-cell p-5">
              <IconChip name={h.icon} />
              <div className="mt-4 text-sm font-semibold text-ink">{h.title}</div>
              <div className="mt-1 text-xs leading-relaxed text-mute">{h.body}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 4. Masthead: title and summary on a rule, numbered list and form underneath. */
export function HeroPro4({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <Badge text={content.badge || ctx.trustLine} />
        <div className="mt-6 grid grid-cols-1 items-end gap-5 border-b border-hairline pb-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <Headline content={content} ctx={ctx} />
          </div>
          <Lead text={content.subheadline} className="lg:col-span-5" />
        </div>
        <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <ol className="space-y-7 lg:col-span-7">
            {content.highlights.map((h, i) => (
              <li key={h.title} className="flex gap-5">
                <span className="w-6 shrink-0 text-sm font-medium tabular-nums" style={ACCENT_TEXT}>
                  0{i + 1}
                </span>
                <div>
                  <div className="rt-h text-lg font-semibold tracking-tight text-ink">{h.title}</div>
                  <p className="pro-measure mt-1 text-sm leading-relaxed text-mute">{h.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <FormColumn ctx={ctx} className="lg:col-span-5" />
        </div>
      </div>
    </section>
  );
}

/** 5. Host-led: the mentor is introduced right under the headline. */
export function HeroPro5({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`}>
        <div className="space-y-6 lg:col-span-7">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <div className={`${CARD} flex items-center gap-4 p-4 sm:max-w-md`}>
            <Monogram name={ctx.mentorName} className="size-12 text-sm" />
            <div className="min-w-0">
              <div className="text-xs text-mute">Hosted by</div>
              <div className="truncate text-sm font-semibold text-ink">{ctx.mentorName}</div>
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {content.highlights.map((h) => (
              <li key={h.title} className="inline-flex items-center gap-2 text-sm text-ink">
                <Icon name={h.icon} className="size-4 text-accent" aria-hidden="true" />
                {h.title}
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <FormColumn ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 6. Session outline: a connected timeline of highlights beside the form. */
export function HeroPro6({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`}>
        <div className="space-y-6 lg:col-span-7">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <ol className="pt-2">
            {content.highlights.map((h, i) => (
              <li key={h.title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < content.highlights.length - 1 ? (
                  <span className="absolute left-[17px] top-9 bottom-0 w-px bg-hairline-strong" aria-hidden="true" />
                ) : null}
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-card text-xs font-semibold tabular-nums text-ink">
                  {i + 1}
                </span>
                <div className="pt-1.5">
                  <div className="text-sm font-semibold text-ink">{h.title}</div>
                  <div className="mt-0.5 text-sm text-mute">{h.body}</div>
                </div>
              </li>
            ))}
          </ol>
          <Jump label={content.mobileCta} />
        </div>
        <FormColumn ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 7. One framed panel holding copy and form, with highlights as a footer row. */
export function HeroPro7({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <div className="overflow-hidden rounded-[var(--radius-3xl,1.5rem)] border border-hairline bg-bg-alt/60">
          <div className="grid grid-cols-1 items-center gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-14 lg:p-14">
            <div className="space-y-6 lg:col-span-7">
              <Badge text={content.badge || ctx.trustLine} />
              <Headline content={content} ctx={ctx} />
              <Lead text={content.subheadline} />
              <Jump label={content.mobileCta} />
            </div>
            <div className="lg:col-span-5">
              <HeroForm ctx={ctx} />
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-px border-t border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {content.highlights.map((h) => (
              <li key={h.title} className="flex gap-3 bg-card p-5">
                <Icon name={h.icon} className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-ink">{h.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-mute">{h.body}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** 8. Notebook: oversized margin, format table, form in a plain frame. */
export function HeroPro8({ content, ctx }: HeroProps) {
  const bundle = getArchetypeWidgetBundle(ctx.archetype);
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`}>
        <div className="lg:col-span-7">
          <Reveal eager className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/30 pb-3 text-xs text-mute">
            <span>{content.badge || ctx.trustLine}</span>
            <span>Hosted by {ctx.mentorName}</span>
          </Reveal>
          <div className="mt-8 space-y-5">
            <Headline content={content} ctx={ctx} />
            <Lead text={content.subheadline} />
          </div>
          <dl className="mt-8 grid grid-cols-3 border-y border-hairline">
            {bundle.ticketSpecs.map((spec, i) => (
              <div key={spec.label} className={`py-4 ${i > 0 ? "border-l border-hairline pl-4" : ""}`}>
                <dt className="text-[11px] uppercase tracking-wider text-mute">{["Format", "Includes", "Entry"][i] ?? "Detail"}</dt>
                <dd className="mt-1 text-sm font-semibold text-ink">{spec.label}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-6 space-y-2.5">
            {content.highlights.map((h) => (
              <li key={h.title} className="flex gap-3 text-sm text-mute">
                <span className="mt-2 h-px w-4 shrink-0 bg-accent" aria-hidden="true" />
                <span>
                  <span className="font-semibold text-ink">{h.title}.</span> {h.body}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <FormColumn ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 9. Compact centred intro above a two-column highlight list and form. */
export function HeroPro9({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
        </div>
        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-10">
          <ul className="order-2 space-y-3 lg:order-1">
            {content.highlights.map((h) => (
              <li key={h.title} className={`${CARD} flex gap-4 p-4`}>
                <IconChip name={h.icon} />
                <div>
                  <div className="text-sm font-semibold text-ink">{h.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-mute">{h.body}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="order-1 lg:order-2">
            <HeroForm ctx={ctx} />
          </div>
        </div>
      </div>
    </section>
  );
}
