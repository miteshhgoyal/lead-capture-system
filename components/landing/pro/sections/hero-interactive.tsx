"use client";

/**
 * Interactive heroes (17-25). Each has one idea the visitor can play with, drawn in the partner's theme.
 * They carry the lead form, so they serve minimal pages as well as full ones.
 */

import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icons";
import type { SectionProps } from "../../sections/types";
import { HeroForm } from "../../sections/ui";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { LiveField, PixelSurface, useScrollVar } from "../interactive/live";
import { ACCENT_TEXT, CARD } from "./_shared";
import { Badge, Headline, IconChip, Jump, Lead } from "./hero-pro";

type HeroProps = SectionProps<"hero">;

const SHELL = "relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const SECTION = "relative isolate overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24";
const SPLIT = "grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14";
const EASE = "ease-[cubic-bezier(.2,.8,.2,1)]";

/** Hides the page's own pattern behind a live one, and hands back to it at the hero's lower edge. */
function Ground() {
  return <div aria-hidden="true" className="absolute inset-0 -z-20 bg-bg [mask-image:linear-gradient(#000_82%,transparent)]" />;
}

function Intro({ content, ctx, center = false }: HeroProps & { center?: boolean }) {
  return (
    <div className={`flex flex-col gap-5 ${center ? "mx-auto max-w-3xl items-center text-center" : "items-start"}`}>
      <Badge text={content.badge || ctx.trustLine} />
      <Headline content={content} ctx={ctx} />
      <Lead text={content.subheadline} />
    </div>
  );
}

function Form({ ctx, className = "" }: { ctx: HeroProps["ctx"]; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`.trim()}>
      <HeroForm ctx={ctx} />
    </div>
  );
}

/** 17. Dots that swell toward the pointer and ripple on a click, around a centred form. */
export function HeroPro17({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <Ground />
      <LiveField
        kind="dots"
        className="-z-10"
        style={{ maskImage: "radial-gradient(70% 62% at 50% 38%, transparent 45%, #000 100%)", WebkitMaskImage: "radial-gradient(70% 62% at 50% 38%, transparent 45%, #000 100%)" }}
      />
      <div className={SHELL}>
        <Intro content={content} ctx={ctx} center />
        <div className="mx-auto mt-6 max-w-sm">
          <Jump label={content.mobileCta} />
        </div>
        <Form ctx={ctx} className="mx-auto mt-9 max-w-xl" />
        <ul className="mx-auto mt-9 flex max-w-4xl flex-wrap justify-center gap-2.5">
          {content.highlights.map((h) => (
            <li key={h.title} className="group flex min-h-[48px] items-center gap-2.5 rounded-full border border-hairline bg-card py-2 pl-3 pr-4 text-sm text-ink transition-colors hover:border-accent">
              <Icon name={h.icon} className="size-4 shrink-0 text-accent transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-125" aria-hidden="true" />
              <span>
                <strong className="font-semibold">{h.title}</strong> <span className="text-mute">{h.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 18. A field of lines that bends around the pointer, running under the highlight row. */
export function HeroPro18({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <Ground />
      <LiveField kind="waves" className="top-[38%]! -z-10 opacity-80 [mask-image:linear-gradient(transparent,#000_35%,#000_80%,transparent)]" />
      <div className={SHELL}>
        <div className={SPLIT}>
          <div className="space-y-6 lg:col-span-7 lg:pt-6">
            <Intro content={content} ctx={ctx} />
            <Jump label={content.mobileCta} />
          </div>
          <Form ctx={ctx} className="lg:col-span-5" />
        </div>
        <ul className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {content.highlights.map((h) => (
            <li key={h.title} className={`${CARD} rt-lift p-5`}>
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

/** 19. Graph cells light up in the pointer's wake; the highlights open one at a time beneath the copy. */
export function HeroPro19({ content, ctx }: HeroProps) {
  const [active, setActive] = useState(0);
  const current = content.highlights[active] ?? content.highlights[0];
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 gap-5 lg:grid-cols-12`}>
        <div className={`${CARD} relative isolate flex flex-col justify-between gap-10 overflow-hidden p-6 sm:p-10 lg:col-span-7`}>
          <LiveField kind="cells" className="-z-10 [mask-image:linear-gradient(120deg,transparent_30%,#000)]" />
          <div className="space-y-6">
            <Intro content={content} ctx={ctx} />
            <Jump label={content.mobileCta} />
          </div>
          {current ? (
            <div data-gsap-skip>
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Highlights">
                {content.highlights.map((h, i) => (
                  <button
                    key={h.title}
                    type="button"
                    role="tab"
                    aria-selected={i === active}
                    onClick={() => setActive(i)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                    className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors ${i === active ? "border-accent bg-accent text-accent-ink" : "border-hairline bg-bg text-ink hover:border-accent"}`}
                  >
                    {h.title}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="mt-4 flex min-h-[64px] items-center gap-4 rounded-[var(--radius-2xl,1rem)] bg-bg p-4">
                <span key={current.title} className="px-in flex items-center gap-4">
                  <IconChip name={current.icon} />
                  <span className="text-sm leading-relaxed text-ink">{current.body}</span>
                </span>
              </div>
            </div>
          ) : null}
        </div>
        <Form ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 20. Highlights dealt like a hand of cards: hover or tap one and the others make room. */
export function HeroPro20({ content, ctx }: HeroProps) {
  const [active, setActive] = useState<number | null>(null);
  const middle = (content.highlights.length - 1) / 2;
  return (
    <section className={SECTION}>
      <div className={`${SHELL} ${SPLIT}`}>
        <div className="space-y-6 lg:col-span-7">
          <Intro content={content} ctx={ctx} />
          <Jump label={content.mobileCta} />
          <div data-gsap-skip className="grid grid-cols-2 gap-3 pt-4 sm:flex sm:justify-center sm:gap-0 sm:px-6 sm:pb-8 sm:pt-10 lg:justify-start" onPointerLeave={() => setActive(null)}>
            {content.highlights.map((h, i) => {
              const lifted = active === i;
              const away = active === null || lifted ? 0 : (i < active ? -1 : 1) * 18;
              return (
                <button
                  key={h.title}
                  type="button"
                  aria-pressed={lifted}
                  onClick={() => setActive(lifted ? null : i)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  className={`px-deal ${CARD} relative flex min-h-[150px] flex-col items-start justify-between gap-5 p-4 text-left shadow-[var(--shadow)] transition-transform duration-500 motion-reduce:transition-none ${EASE} sm:min-h-[210px] sm:w-40 sm:[transform:translate(var(--dx),var(--dy))_rotate(var(--tilt))_scale(var(--grow))] ${i ? "sm:-ml-9" : ""} ${lifted ? "border-accent!" : ""}`}
                  style={{
                    "--tilt": `${lifted ? 0 : (i - middle) * 6}deg`,
                    "--dx": `${away}px`,
                    "--dy": `${lifted ? -20 : Math.abs(i - middle) * 9}px`,
                    "--grow": lifted ? 1.06 : 1,
                    zIndex: lifted ? 10 : i,
                    animationDelay: `${i * 90}ms`,
                  } as CSSProperties}
                >
                  <IconChip name={h.icon} />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{h.title}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-mute">{h.body}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <Form ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

function FlipTile({ h }: { h: HeroProps["content"]["highlights"][number] }) {
  const [on, setOn] = useState(false);
  const face = "flex min-h-[132px] flex-col justify-between gap-4 rounded-[var(--radius-2xl,1rem)] border p-5 [backface-visibility:hidden] [grid-area:1/1]";
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn((v) => !v)} className="group block w-full text-left [perspective:900px]">
      <span
        className={`grid transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)] ${EASE} ${on ? "[transform:rotateY(180deg)]" : ""}`}
      >
        <span className={`${face} border-hairline bg-card`}>
          <IconChip name={h.icon} />
          <span className="text-base font-semibold text-ink">{h.title}</span>
        </span>
        <span className={`${face} border-accent bg-accent text-accent-ink [transform:rotateY(180deg)]`}>
          <Icon name={h.icon} className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium leading-relaxed">{h.body}</span>
        </span>
      </span>
    </button>
  );
}

/** 21. Form first, then copy above four tiles that turn over to show their detail. */
export function HeroPro21({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} ${SPLIT}`}>
        <div className="space-y-7 lg:order-2 lg:col-span-7">
          <Intro content={content} ctx={ctx} />
          <Jump label={content.mobileCta} />
          <div data-gsap-skip className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {content.highlights.map((h) => (
              <FlipTile key={h.title} h={h} />
            ))}
          </div>
        </div>
        <Form ctx={ctx} className="lg:order-1 lg:col-span-5" />
      </div>
    </section>
  );
}

/** 22. A wide panel of compass needles that turn to the pointer, with the form set into it. */
export function HeroPro22({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <Badge text={content.badge || ctx.trustLine} />
            <Headline content={content} ctx={ctx} />
          </div>
          <div className="space-y-5 lg:col-span-4">
            <Lead text={content.subheadline} />
            <Jump label={content.mobileCta} />
          </div>
        </div>
        <div className="relative isolate mt-10 grid grid-cols-1 gap-8 overflow-hidden rounded-[var(--radius-3xl,1.5rem)] border border-hairline bg-bg-alt p-4 sm:p-8 lg:grid-cols-12 lg:p-10">
          <LiveField kind="needles" className="-z-10" />
          <ul className="flex flex-col justify-end gap-2.5 lg:col-span-5">
            {content.highlights.map((h) => (
              <li key={h.title} className="flex items-center gap-3.5 rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-3.5">
                <IconChip name={h.icon} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{h.title}</span>
                  <span className="block text-xs leading-relaxed text-mute">{h.body}</span>
                </span>
              </li>
            ))}
          </ul>
          <Form ctx={ctx} className="lg:col-span-6 lg:col-start-7" />
        </div>
      </div>
    </section>
  );
}

/** 23. A board that lies back under the headline and stands up as the visitor scrolls. */
export function HeroPro23({ content, ctx }: HeroProps) {
  const ref = useScrollVar<HTMLDivElement>({ from: 0.72, over: 0.4 });
  return (
    <section className={SECTION}>
      <div className={SHELL}>
        <Intro content={content} ctx={ctx} center />
        <div className="mx-auto mt-6 max-w-sm">
          <Jump label={content.mobileCta} />
        </div>
        <div ref={ref} data-gsap-skip className="mt-10 [perspective:1400px]">
          <div
            className="grid grid-cols-1 overflow-hidden rounded-[var(--radius-3xl,1.5rem)] border border-hairline-strong bg-card shadow-[var(--shadow-lg)] lg:origin-top lg:grid-cols-12 lg:[transform:rotateX(calc((1-var(--p,1))*9deg))_scale(calc(0.95+var(--p,1)*0.05))]"
          >
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
              {content.highlights.map((h, i) => (
                <li key={h.title} className="group relative flex items-center gap-4 overflow-hidden border-b border-hairline p-5 lg:p-7">
                  <span aria-hidden="true" className={`absolute inset-0 origin-left scale-x-0 bg-accent/10 transition-transform duration-500 group-hover:scale-x-100 ${EASE}`} />
                  <span className="relative text-sm tabular-nums" style={ACCENT_TEXT}>{i + 1}.</span>
                  <span className="relative min-w-0">
                    <span className="block text-base font-semibold text-ink">{h.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-mute">{h.body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="bg-bg-alt p-3 sm:p-6 lg:col-span-6 lg:border-l lg:border-hairline">
              <HeroForm ctx={ctx} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** 24. Highlights on a dial. It turns once by itself, then belongs to the visitor. */
export function HeroPro24({ content, ctx }: HeroProps) {
  const reduced = usePrefersReducedMotion();
  const count = content.highlights.length;
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const turning = auto && !reduced && count > 1;

  useEffect(() => {
    if (!turning) return;
    let turns = 0;
    const id = window.setInterval(() => {
      turns += 1;
      setActive((a) => (a + 1) % count);
      if (turns >= count) setAuto(false);
    }, 2200);
    return () => window.clearInterval(id);
  }, [turning, count]);

  const choose = (i: number) => {
    setAuto(false);
    setActive((i + count) % count);
  };

  return (
    <section className={SECTION}>
      <div className={`${SHELL} ${SPLIT}`}>
        <div className="space-y-7 lg:col-span-7">
          <Intro content={content} ctx={ctx} />
          <Jump label={content.mobileCta} />
          <div
            data-gsap-skip
            className="relative h-[268px] overflow-hidden border-y border-hairline [mask-image:linear-gradient(transparent,#000_14%,#000_86%,transparent)]"
            onPointerEnter={() => setAuto(false)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const next = (active + (e.key === "ArrowDown" ? 1 : -1) + count) % count;
              choose(next);
              e.currentTarget.querySelectorAll("button")[next]?.focus({ preventScroll: true });
            }}
          >
            <span aria-hidden="true" className="absolute -left-[330px] top-1/2 size-[360px] -translate-y-1/2 rounded-full border border-dashed border-hairline-strong transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `translateY(-50%) rotate(${active * -40}deg)` }} />
            {content.highlights.map((h, i) => {
              // Shortest way round, so the last and first items sit next to each other.
              const raw = (((i - active) % count) + count) % count;
              const d = raw > count / 2 ? raw - count : raw;
              const on = d === 0;
              return (
                <button
                  key={h.title}
                  type="button"
                  aria-pressed={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => choose(i)}
                  className={`absolute left-0 top-1/2 flex h-[84px] w-full items-center gap-4 pl-12 pr-2 text-left transition-[transform,opacity] duration-700 motion-reduce:transition-none ${EASE}`}
                  style={{ transform: `translate(${Math.abs(d) * -14}px, calc(-50% + ${d * 84}px)) scale(${on ? 1 : 0.88})`, transformOrigin: "0 50%", opacity: Math.abs(d) > 1 ? 0 : on ? 1 : 0.75 }}
                >
                  <span aria-hidden="true" className={`absolute left-[25px] size-2.5 rounded-full transition-colors ${on ? "bg-accent" : "bg-hairline-strong"}`} />
                  <IconChip name={h.icon} />
                  <span className="min-w-0">
                    <span className="rt-h block text-lg font-semibold tracking-tight text-ink">{h.title}</span>
                    <span className="block text-sm leading-snug text-mute">{h.body}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <Form ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}

/** 25. A bento of cards whose surface blooms with pixels wherever the pointer lands. */
export function HeroPro25({ content, ctx }: HeroProps) {
  return (
    <section className={SECTION}>
      <div className={`${SHELL} grid grid-cols-1 gap-4 lg:grid-cols-12`}>
        <div className="flex flex-col gap-4 lg:col-span-7">
          <PixelSurface className="flex-1">
            <div className="flex h-full flex-col justify-center gap-6 p-6 sm:p-10">
              <Intro content={content} ctx={ctx} />
              <Jump label={content.mobileCta} />
            </div>
          </PixelSurface>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {content.highlights.map((h) => (
              <PixelSurface key={h.title}>
                <div className="flex items-start gap-4 p-5">
                  <IconChip name={h.icon} />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink">{h.title}</div>
                    <div className="mt-1 text-xs leading-relaxed text-mute">{h.body}</div>
                  </div>
                </div>
              </PixelSurface>
            ))}
          </div>
        </div>
        <Form ctx={ctx} className="lg:col-span-5" />
      </div>
    </section>
  );
}
