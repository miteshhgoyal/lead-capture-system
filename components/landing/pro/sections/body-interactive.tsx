"use client";

/** Interactive body sections: each answers the pointer, a tap or the scroll, and reads complete without any of them. */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, Quote } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { TiltCard } from "../../fx/interactive";
import { usePrefersReducedMotion } from "../../motion/hooks";
import type { SectionProps } from "../../sections/types";
import { Container, CtaButton, Section, initials } from "../../sections/ui";
import { usePointerDrag } from "../hooks/usePointerDrag";
import { PixelSurface, useCentredItem, useScrollVar } from "../interactive/live";
import { ACCENT_TEXT, CARD, Kicker, Monogram, ProBandHeader, SECTION_Y, SocialRow, statText } from "./_shared";

const num = (i: number) => String(i + 1).padStart(2, "0");
const H3 = "rt-h font-semibold tracking-tight text-ink";
const H2 = "rt-h text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem]";
const EASE = "ease-[cubic-bezier(.2,.8,.2,1)]";
const ROUND_BUTTON = "flex size-12 items-center justify-center rounded-full border border-hairline-strong bg-card text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-40";

function Chip({ icon }: { icon: SectionProps<"features">["content"]["items"][number]["icon"] }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
      <Icon name={icon} className="size-5" aria-hidden="true" />
    </span>
  );
}

/* ── Features 13-15 ────────────────────────────────────────────────────────── */

/** 13. Cards that bloom with pixels under the pointer. */
export function FeaturesPro13({ content }: SectionProps<"features">) {
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {content.items.map((item) => (
            <PixelSurface key={item.title}>
              <div className="flex h-full min-h-[190px] flex-col justify-between gap-8 p-7">
                <Chip icon={item.icon} />
                <div>
                  <h3 className={`${H3} text-lg`}>{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
                </div>
              </div>
            </PixelSurface>
          ))}
        </div>
      </Container>
    </Section>
  );
}

const WIDE = "(min-width: 1024px)";
function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(WIDE).matches,
    () => false
  );
}

/** 14. On wide screens scrolling down moves the cards sideways; elsewhere they swipe. */
export function FeaturesPro14({ content }: SectionProps<"features">) {
  const reduced = usePrefersReducedMotion();
  const pinned = useWide() && !reduced;
  const track = useScrollVar<HTMLDivElement>({ from: 0, to: 1 });
  return (
    <Section id="learn" className="border-t border-hairline">
      <div ref={track} style={pinned ? { height: `${100 + content.items.length * 35}vh` } : undefined}>
        <div className={pinned ? "sticky top-0 flex h-screen flex-col justify-center" : "py-16"}>
          <Container className="w-full">
            <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </Container>
          <div
            data-gsap-skip
            className={`mt-10 [container-type:inline-size] ${pinned ? "overflow-hidden" : "snap-x snap-mandatory overflow-x-auto"}`}
            role="region"
            aria-label={content.title}
            tabIndex={pinned ? undefined : 0}
          >
            <ol
              className="flex w-max gap-4 px-4 pb-4 sm:px-6 lg:px-[max(2rem,calc((100cqw-80rem)/2+2rem))]"
              style={pinned ? { transform: "translate3d(calc(var(--p, 0) * min(0px, 100cqw - 100%)), 0, 0)" } : undefined}
            >
              {content.items.map((item, i) => (
                <li key={item.title} className={`${CARD} flex min-h-[300px] w-[78cqw] max-w-[440px] shrink-0 snap-center flex-col justify-between gap-10 p-7 sm:p-9 lg:w-[440px]`}>
                  <div className="flex items-center justify-between">
                    <Chip icon={item.icon} />
                    <span className="text-sm tabular-nums text-mute">{num(i)}</span>
                  </div>
                  <div>
                    <h3 className={`${H3} text-xl sm:text-2xl`}>{item.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-mute sm:text-base">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <Container className="mt-4 w-full">
            <div aria-hidden="true" className={`h-px bg-hairline-strong ${pinned ? "" : "hidden"}`}>
              <div className="h-[3px] -translate-y-px origin-left bg-accent" style={{ transform: "scaleX(var(--p, 0))" }} />
            </div>
          </Container>
        </div>
      </div>
    </Section>
  );
}

/** 15. Panels side by side: the chosen one opens wide and the rest make room. */
export function FeaturesPro15({ content }: SectionProps<"features">) {
  const [active, setActive] = useState(0);
  return (
    <Section id="learn" className={SECTION_Y}>
      <Container>
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div data-gsap-skip className="mt-10 flex flex-col gap-3 lg:h-[380px] lg:flex-row">
          {content.items.map((item, i) => {
            const on = i === active;
            return (
              <button
                key={item.title}
                type="button"
                aria-expanded={on}
                onClick={() => setActive(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                className={`flex min-h-[72px] min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-[var(--radius-3xl,1.5rem)] border p-6 text-left transition-[flex-grow,background-color,border-color] duration-500 motion-reduce:transition-none ${EASE} lg:basis-0 ${on ? "border-accent bg-accent/10 lg:grow-[3.4]" : "border-hairline bg-card lg:grow"}`}
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors ${on ? "bg-accent text-accent-ink" : "bg-accent/10 text-accent"}`}>
                  <Icon name={item.icon} className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className={`${H3} block text-lg ${on ? "lg:text-2xl" : "lg:text-base"}`}>{item.title}</span>
                  <span className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <span className="overflow-hidden">
                      <span className="block pt-3 text-sm leading-relaxed text-mute sm:text-base lg:w-[420px] lg:max-w-full">{item.body}</span>
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

/* ── Steps 11-12 ───────────────────────────────────────────────────────────── */

/** 11. A winding path that draws itself from step to step as the page scrolls. */
export function StepsPro11({ content }: SectionProps<"steps">) {
  const ref = useScrollVar<HTMLOListElement>({ from: 0.7, to: 0.6 });
  const n = content.items.length;
  const path = content.items
    .map((_, i) => `C ${i % 2 ? 10 : 90} ${i * 100 + 30}, ${i % 2 ? 10 : 90} ${i * 100 + 70}, 50 ${(i + 1) * 100}`)
    .join(" ");
  const line = { d: `M 50 0 ${path}`, fill: "none", vectorEffect: "non-scaling-stroke" } as const;
  const reveal = { clipPath: "inset(0 -10px calc((1 - var(--p, 1)) * 100%) -10px)" };
  return (
    <Section id="how" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol ref={ref} data-gsap-skip className="relative mt-14 grid auto-rows-fr grid-cols-1 gap-y-6 md:gap-y-0">
          <svg aria-hidden="true" viewBox={`0 0 100 ${n * 100}`} preserveAspectRatio="none" className="absolute left-1/2 top-0 hidden h-full w-[150px] -translate-x-1/2 overflow-visible md:block">
            <path {...line} stroke="var(--hairline-strong)" strokeWidth={2} strokeDasharray="4 7" />
          </svg>
          <svg aria-hidden="true" viewBox={`0 0 100 ${n * 100}`} preserveAspectRatio="none" className="absolute left-1/2 top-0 hidden h-full w-[150px] -translate-x-1/2 overflow-visible md:block" style={reveal}>
            <path {...line} stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" />
          </svg>
          <span aria-hidden="true" className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-hairline-strong md:hidden" />
          <span aria-hidden="true" className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-accent md:hidden" style={reveal} />
          {content.items.map((item, i) => (
            <li key={item.title} className="group relative grid grid-cols-1 items-center pl-14 md:min-h-[190px] md:grid-cols-[1fr_150px_1fr] md:pl-0">
              <span
                className={`absolute left-0 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border-2 border-accent bg-bg text-sm font-semibold tabular-nums text-ink transition-transform duration-300 group-hover:scale-125 ${i % 2 ? "md:left-[calc(50%-65px)]" : "md:left-[calc(50%+25px)]"}`}
              >
                {i + 1}
              </span>
              <div className={`${CARD} rt-lift p-6 ${i % 2 ? "md:col-start-3" : "md:col-start-1"}`}>
                <h3 className={`${H3} text-lg`}>{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 12. The heading stays put with a counter that follows the step being read. */
export function StepsPro12({ content }: SectionProps<"steps">) {
  const [ref, active] = useCentredItem<HTMLOListElement>();
  const n = content.items.length;
  return (
    <Section id="how" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
              <div aria-hidden="true" data-gsap-skip className="mt-10 hidden items-end gap-5 lg:flex">
                <span className="block h-[104px] overflow-hidden text-[104px] font-medium leading-none tabular-nums" style={ACCENT_TEXT}>
                  <span className={`block transition-transform duration-700 motion-reduce:transition-none ${EASE}`} style={{ transform: `translateY(${-104 * active}px)` }}>
                    {content.items.map((item, i) => (
                      <i key={item.title} className="block h-[104px] not-italic">{i + 1}</i>
                    ))}
                  </span>
                </span>
                <span className="flex gap-1.5 pb-4">
                  {content.items.map((item, i) => (
                    <i key={item.title} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-10 bg-accent" : "w-4 bg-hairline-strong"}`} />
                  ))}
                </span>
              </div>
            </div>
          </div>
          <ol ref={ref} data-gsap-skip className="flex flex-col gap-4 lg:col-span-7 lg:gap-8">
            {content.items.map((item, i) => (
              <li
                key={item.title}
                data-step={i}
                className={`flex flex-col justify-center rounded-[var(--radius-2xl,1rem)] border p-7 transition-[border-color,background-color,transform] duration-500 motion-reduce:transition-none sm:p-9 lg:min-h-[230px] ${EASE} ${i === active ? "border-accent bg-accent/10 lg:-translate-x-3" : "border-hairline bg-card"}`}
              >
                <span className="text-xs font-semibold tabular-nums text-mute">{i + 1} / {n}</span>
                <h3 className={`${H3} mt-3 text-xl sm:text-2xl`}>{item.title}</h3>
                <p className="pro-measure mt-3 text-sm leading-relaxed text-mute sm:text-base">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}

/* ── Mentor 9 ──────────────────────────────────────────────────────────────── */

/** 9. The bio inks itself in word by word as it is scrolled into view, beside a plate that tilts. */
export function MentorPro9({ content, ctx }: SectionProps<"mentor">) {
  const ref = useScrollVar<HTMLParagraphElement>({ from: 0.85, to: 0.55 });
  const words = (ctx.mentorBio || content.body).trim().split(/\s+/);
  return (
    <Section id="mentor" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div data-gsap-skip className="lg:col-span-4">
            <TiltCard max={9}>
              <div className={`${CARD} flex aspect-square flex-col justify-between p-7 shadow-[var(--shadow)]`}>
                <span className="text-xs text-mute">{ctx.brandName}</span>
                <span aria-hidden="true" className="self-center text-7xl font-medium tracking-tight" style={ACCENT_TEXT}>{initials(ctx.mentorName)}</span>
                <span className="border-t border-hairline pt-4 text-sm text-ink">
                  {ctx.mentorName} <span className="text-mute">· {content.role}</span>
                </span>
              </div>
            </TiltCard>
          </div>
          <div className="lg:col-span-8">
            <Kicker>{content.badge}</Kicker>
            <h2 className={`${H2} mt-4`}>{content.title}</h2>
            <p ref={ref} data-gsap-skip className="rt-h mt-6 text-lg leading-relaxed text-ink sm:text-xl">
              {words.map((word, i) => (
                <span key={i} style={{ opacity: `clamp(0.3, calc((var(--p, 1) * ${words.length + 4} - ${i}) / 4), 1)` }}>
                  {word}{" "}
                </span>
              ))}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <CtaButton className="min-h-[48px] px-6 text-sm">
                {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </CtaButton>
              <SocialRow socialLinks={ctx.socialLinks} />
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Stats 9 ───────────────────────────────────────────────────────────────── */

function FlapTile({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setRun(1);
        io.disconnect();
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} onPointerEnter={(e) => e.pointerType === "mouse" && setRun((r) => r + 1)} className="bg-bg p-6 transition-colors hover:bg-card sm:p-8">
      <dd className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        <span className="sr-only">{value}</span>
        <span key={run} aria-hidden="true" className="block [perspective:400px]">
          {value.split(" ").map((word, w) => (
            <span key={w} className="mr-[0.25em] inline-block whitespace-nowrap last:mr-0">
              {Array.from(word).map((char, i) => (
                <span key={i} className={run ? "px-flap inline-block" : "inline-block"} style={{ animationDelay: `${(w * 3 + i) * 45}ms` }}>
                  {char}
                </span>
              ))}
            </span>
          ))}
        </span>
      </dd>
      <dt className="mt-2 text-sm leading-relaxed text-mute">{label}</dt>
    </div>
  );
}

/** 9. A departures board: each value flips into place, and flips again under the pointer. */
export function StatsPro9({ content }: SectionProps<"stats">) {
  return (
    <Section id="stats" className="border-t border-hairline py-12 lg:py-16">
      <Container>
        <dl data-gsap-skip className="pro-lattice grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item) => (
            <FlapTile key={item.label} value={statText(item)} label={item.label} />
          ))}
        </dl>
      </Container>
    </Section>
  );
}

/* ── Testimonials 10 ───────────────────────────────────────────────────────── */

/** 10. A pile of quotes to flick through by dragging, with buttons for everyone else. */
export function TestimonialsPro10({ content, ctx }: SectionProps<"testimonials">) {
  const list = ctx.testimonials;
  const [top, setTop] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const move = (by: number) => setTop((t) => (t + by + list.length) % list.length);
  const { dragging, onPointerDown } = usePointerDrag({
    disabled: list.length < 2,
    onMove: ({ dx }) => {
      if (card.current) card.current.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    },
    onEnd: ({ dx, quick, cancelled }) => {
      if (card.current) card.current.style.transform = "";
      if (!cancelled && (Math.abs(dx) > 90 || (quick && Math.abs(dx) > 24))) move(dx < 0 ? 1 : -1);
    },
  });
  if (list.length === 0) return null;
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
            {list.length > 1 ? (
              <div className="mt-8 flex items-center gap-3">
                <button type="button" aria-label="Previous review" onClick={() => move(-1)} className={ROUND_BUTTON}>
                  <ArrowLeft className="size-5" aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next review" onClick={() => move(1)} className={ROUND_BUTTON}>
                  <ArrowRight className="size-5" aria-hidden="true" />
                </button>
                <span className="text-sm tabular-nums text-mute" aria-live="polite">{top + 1} / {list.length}</span>
              </div>
            ) : null}
          </div>
          <div data-gsap-skip className="grid pb-8 lg:col-span-7">
            {list.map((t, i) => {
              const depth = (i - top + list.length) % list.length;
              const front = depth === 0;
              return (
                <div
                  key={`${t.name}-${i}`}
                  className={`[grid-area:1/1] transition-[transform,opacity] duration-500 motion-reduce:transition-none ${EASE}`}
                  style={{ transform: `translateY(${Math.min(depth, 2) * 14}px) scale(${1 - Math.min(depth, 2) * 0.045})`, zIndex: list.length - depth, opacity: depth > 2 ? 0 : 1 }}
                  aria-hidden={!front || undefined}
                >
                  <div
                    ref={front ? card : undefined}
                    onPointerDown={front ? onPointerDown : undefined}
                    className={`h-full touch-pan-y select-none ${dragging && front ? "cursor-grabbing" : `transition-transform duration-500 ${list.length > 1 ? "cursor-grab" : ""}`}`}
                  >
                    <figure className={`${CARD} flex h-full min-h-[280px] flex-col justify-between gap-8 p-7 shadow-[var(--shadow)] sm:p-10`}>
                      <Quote className="size-7 text-accent" aria-hidden="true" />
                      <blockquote className="text-lg leading-relaxed text-ink sm:text-xl">{t.quote}</blockquote>
                      <figcaption className="flex items-center gap-3 border-t border-hairline pt-5">
                        <Monogram name={t.name} className="size-10 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">{t.name}</span>
                          {t.role ? <span className="block truncate text-xs text-mute">{t.role}</span> : null}
                        </span>
                      </figcaption>
                    </figure>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Offer 10 ──────────────────────────────────────────────────────────────── */

/** 10. What is included ticks itself off while scrolling, beside a price card that stays in view. */
export function OfferPro10({ content }: SectionProps<"offer">) {
  const n = content.items.length;
  const [done, setDone] = useState(n);
  const ref = useScrollVar<HTMLUListElement>({ from: 0.8, to: 0.62, onChange: (p) => setDone(Math.round(p * n)) });
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          <ul ref={ref} data-gsap-skip className="border-t border-hairline lg:col-span-7">
            {content.items.map((item, i) => {
              const on = i < done;
              return (
                <li key={item} className="relative flex items-center gap-4 overflow-hidden border-b border-hairline px-2 py-5 text-base text-ink">
                  <span aria-hidden="true" className={`absolute inset-0 origin-left bg-accent/10 transition-transform duration-700 motion-reduce:transition-none ${EASE} ${on ? "scale-x-100" : "scale-x-0"}`} />
                  <span aria-hidden="true" className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-500 motion-reduce:transition-none ${EASE} ${on ? "scale-100 border-accent bg-accent text-accent-ink" : "scale-90 border-hairline-strong text-transparent"}`}>
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  <span className="relative">{item}</span>
                </li>
              );
            })}
          </ul>
          <div data-gsap-skip className="lg:sticky lg:top-28 lg:col-span-5">
            <TiltCard max={5}>
              <div className={`${CARD} flex flex-col gap-6 p-7 shadow-[var(--shadow-lg)] sm:p-9`}>
                <div>
                  <div className="rt-h text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{content.priceLabel}</div>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{content.priceNote}</p>
                </div>
                <div aria-hidden="true" className="flex gap-1.5">
                  {content.items.map((item, i) => (
                    <i key={item} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i < done ? "bg-accent" : "bg-hairline-strong"}`} />
                  ))}
                </div>
                <CtaButton className="min-h-[50px] w-full px-6 text-sm">
                  {content.ctaLabel} <ArrowRight className="size-4" aria-hidden="true" />
                </CtaButton>
              </div>
            </TiltCard>
          </div>
        </div>
      </Container>
    </Section>
  );
}
