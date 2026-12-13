"use client";

import { Icon } from "@/components/ui/icons";
import type { SectionProps } from "../../sections/types";
import { HeroForm } from "../../sections/ui";
import { ACCENT_TEXT, CARD, Monogram } from "./_shared";
import { Badge, Headline, IconChip, Jump, Lead } from "./hero-pro";

type HeroProps = SectionProps<"hero">;

const SHELL = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const SECTION = "relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24";
const SPLIT = `${SHELL} grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14`;

type Highlight = HeroProps["content"]["highlights"][number];

/** A plain tick-free list of the highlight titles. */
function Titles({ items, center = false }: { items: Highlight[]; center?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink ${center ? "justify-center" : ""}`}>
      {items.map((h) => (
        <li key={h.title} className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {h.title}
        </li>
      ))}
    </ul>
  );
}

/** 10. Wide headline across the top, then detail cards beside the form. */
export function HeroPro10({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <Badge text={content.badge || ctx.trustLine} />
        <div className="mt-5 grid grid-cols-1 items-end gap-5 border-b border-hairline pb-8 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-7">
            <Headline content={content} ctx={ctx} />
          </div>
          <div className="lg:col-span-5">
            <Lead text={content.subheadline} />
          </div>
        </div>
      </div>
      <div className={`${SPLIT} mt-8`}>
        <div className="space-y-6 lg:col-span-7">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {content.highlights.map((h) => (
              <li key={h.title} className={`${CARD} p-5`}>
                <IconChip name={h.icon} />
                <div className="mt-4 text-sm font-semibold text-ink">{h.title}</div>
                <div className="mt-1 text-xs leading-relaxed text-mute">{h.body}</div>
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <div className="lg:col-span-5">
          <HeroForm ctx={ctx} />
        </div>
      </div>
    </section>
  );
}

/** 11. Tinted left panel holds the copy; the form sits on the plain side. */
export function HeroPro11({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12`}>
        <div className="flex min-w-0 flex-col justify-between gap-10 rounded-[var(--radius-3xl,1.5rem)] bg-accent/10 p-6 sm:p-10 lg:col-span-7">
          <div className="space-y-5">
            <Badge text={content.badge || ctx.trustLine} />
            <Headline content={content} ctx={ctx} />
            <Lead text={content.subheadline} />
          </div>
          <Titles items={content.highlights} />
          <Jump label={content.mobileCta} />
        </div>
        <div className="self-center lg:col-span-5">
          <HeroForm ctx={ctx} />
        </div>
      </div>
    </section>
  );
}

/** 12. Narrow reading column: headline, form, then a numbered list underneath. */
export function HeroPro12({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <Badge text={content.badge || ctx.trustLine} />
        <div className="mt-5 space-y-4">
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
        </div>
        <div className="mt-8">
          <HeroForm ctx={ctx} />
        </div>
        <ol className="mt-10 border-t border-hairline">
          {content.highlights.map((h, i) => (
            <li key={h.title} className="flex gap-4 border-b border-hairline py-4">
              <span className="text-sm font-semibold tabular-nums" style={ACCENT_TEXT}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">{h.title}</div>
                <div className="mt-0.5 text-sm text-mute">{h.body}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** 13. Host line above the headline, so the person leads the page. */
export function HeroPro13({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SPLIT}>
        <div className="space-y-6 lg:col-span-7">
          <div className="flex items-center gap-3">
            <Monogram name={ctx.mentorName} />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">{ctx.mentorName}</div>
              <div className="text-xs text-mute">{content.badge || ctx.trustLine}</div>
            </div>
          </div>
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {content.highlights.map((h) => (
              <li key={h.title} className="border-l-2 border-accent/40 pl-4">
                <div className="text-sm font-semibold text-ink">{h.title}</div>
                <div className="mt-0.5 text-xs leading-relaxed text-mute">{h.body}</div>
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <div className="lg:col-span-5">
          <HeroForm ctx={ctx} />
        </div>
      </div>
    </section>
  );
}

/** 14. Centred intro over a band that pairs highlights (two each side) with the form. */
export function HeroPro14({ content, ctx }: HeroProps) {
  const half = Math.ceil(content.highlights.length / 2);
  const side = (items: Highlight[], align: string) => (
    <ul className={`space-y-8 ${align}`}>
      {items.map((h) => (
        <li key={h.title}>
          <Icon name={h.icon} className="inline-block size-5 text-accent" aria-hidden="true" />
          <div className="mt-2 text-sm font-semibold text-ink">{h.title}</div>
          <div className="mt-1 text-sm leading-relaxed text-mute">{h.body}</div>
        </li>
      ))}
    </ul>
  );
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Badge text={content.badge || ctx.trustLine} />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
        </div>
        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_minmax(0,28rem)_1fr]">
          <div className="order-2 lg:order-1">{side(content.highlights.slice(0, half), "lg:text-right")}</div>
          <div className="order-1 lg:order-2">
            <HeroForm ctx={ctx} />
          </div>
          <div className="order-3">{side(content.highlights.slice(half), "")}</div>
        </div>
      </div>
    </section>
  );
}

/** 15. Card-framed headline block with highlights as a stacked ledger beneath. */
export function HeroPro15({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SPLIT}>
        <div className={`${CARD} min-w-0 overflow-hidden lg:col-span-7`}>
          <div className="space-y-5 p-6 sm:p-9">
            <Badge text={content.badge || ctx.trustLine} />
            <Headline content={content} ctx={ctx} />
            <Lead text={content.subheadline} />
          </div>
          <dl className="border-t border-hairline bg-bg-alt/50">
            {content.highlights.map((h) => (
              <div key={h.title} className="grid grid-cols-1 gap-1 border-b border-hairline px-6 py-4 last:border-b-0 sm:grid-cols-12 sm:gap-4 sm:px-9">
                <dt className="text-sm font-semibold text-ink sm:col-span-5">{h.title}</dt>
                <dd className="text-sm text-mute sm:col-span-7">{h.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="space-y-4 lg:col-span-5">
          <Jump label={content.mobileCta} />
          <HeroForm ctx={ctx} />
        </div>
      </div>
    </section>
  );
}

/** 16. Oversized rule and left-hung headline, form pushed down for an editorial offset. */
export function HeroPro16({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SPLIT}>
        <div className="space-y-6 lg:col-span-6">
          <span className="block h-1 w-14 rounded-full bg-accent" aria-hidden="true" />
          <Headline content={content} ctx={ctx} />
          <Lead text={content.subheadline} />
          <p className="text-sm text-mute">{content.badge || ctx.trustLine}</p>
          <ul className="space-y-3">
            {content.highlights.map((h) => (
              <li key={h.title} className="flex gap-3 text-sm">
                <Icon name={h.icon} className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                <span className="text-mute">
                  <span className="font-semibold text-ink">{h.title}.</span> {h.body}
                </span>
              </li>
            ))}
          </ul>
          <Jump label={content.mobileCta} />
        </div>
        <div className="lg:col-span-5 lg:col-start-8 lg:mt-12">
          <HeroForm ctx={ctx} />
        </div>
      </div>
    </section>
  );
}
