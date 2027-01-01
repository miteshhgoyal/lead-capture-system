"use client";

/** Interactive FAQ, closing call, extra bands, navbars and footers. */

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, Check, Menu, Minus, X } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { ThemeToggle } from "../../ThemeToggle";
import { usePrefersReducedMotion } from "../../motion/hooks";
import type { PageContext, SectionProps } from "../../sections/types";
import { BrandLogo, Container, CtaButton, Section, scrollToForm } from "../../sections/ui";
import { LiveField, useCentredItem, useScrollVar } from "../interactive/live";
import { CARD, Kicker, Monogram, ProBandHeader, SECTION_Y, SocialRow } from "./_shared";

const H3 = "rt-h font-semibold tracking-tight text-ink";
const H2 = "rt-h text-[1.75rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.25rem]";
const EASE = "ease-[cubic-bezier(.2,.8,.2,1)]";

/* ── FAQ 9 ─────────────────────────────────────────────────────────────────── */

/** 9. Questions are sent like messages, and the answers arrive in the conversation. */
export function FaqPro9({ content, ctx }: SectionProps<"faq">) {
  const items = content.items ?? ctx.faqs;
  const reduced = usePrefersReducedMotion();
  const [asked, setAsked] = useState<number[]>([0]);
  const [typing, setTyping] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    // Scroll the conversation only, never the page.
    if (asked.length > 1) thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [asked, typing, reduced]);

  const ask = (i: number) => {
    window.clearTimeout(timer.current);
    setAsked((prev) => [...prev.filter((q) => q !== i), i]);
    setTyping(!reduced);
    if (!reduced) timer.current = window.setTimeout(() => setTyping(false), 650);
  };

  return (
    <Section id="faq" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div data-gsap-skip className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <ul className="flex flex-col gap-2.5 lg:col-span-5">
            {items.map((item, i) => {
              const on = asked[asked.length - 1] === i;
              return (
                <li key={item.q}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => ask(i)}
                    className={`group flex min-h-[52px] w-full items-center justify-between gap-4 rounded-[var(--radius-2xl,1rem)] border px-5 py-3.5 text-left text-sm font-medium text-ink transition-colors ${on ? "border-accent bg-accent/10" : "border-hairline bg-card hover:border-accent"}`}
                  >
                    {item.q}
                    {asked.includes(i) ? (
                      <Check className="size-4 shrink-0 text-accent" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="size-4 shrink-0 text-mute transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={`${CARD} flex flex-col lg:col-span-7`}>
            <div className="flex items-center gap-3 border-b border-hairline px-5 py-4">
              <Monogram name={ctx.mentorName} className="size-9 text-xs" />
              <span className="truncate text-sm font-semibold text-ink">{ctx.mentorName}</span>
            </div>
            <div ref={thread} aria-live="polite" className="flex h-[420px] flex-col gap-5 overflow-y-auto p-5 sm:p-6">
              {asked.map((i, at) => {
                const item = items[i];
                if (!item) return null;
                const waiting = typing && at === asked.length - 1;
                return (
                  <div key={item.q} className="flex flex-col gap-2.5">
                    <p className="px-in max-w-[85%] self-end rounded-2xl rounded-br-sm bg-accent px-4 py-3 text-sm leading-relaxed text-accent-ink">{item.q}</p>
                    {waiting ? (
                      <span aria-hidden="true" className="flex gap-1.5 self-start rounded-2xl rounded-bl-sm bg-bg-alt px-4 py-4">
                        {[0, 1, 2].map((d) => (
                          <i key={d} className="px-typing size-1.5 rounded-full bg-mute" style={{ animationDelay: `${d * 140}ms` }} />
                        ))}
                      </span>
                    ) : (
                      <p className="px-in max-w-[92%] self-start rounded-2xl rounded-bl-sm bg-bg-alt px-4 py-3 text-sm leading-relaxed text-ink">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── CTA 9-10 ──────────────────────────────────────────────────────────────── */

/** 9. The closing line on a field of dots that part for the pointer. */
export function CtaPro9({ content }: SectionProps<"cta">) {
  return (
    <Section className="relative isolate overflow-hidden border-t border-hairline bg-bg py-24 lg:py-32">
      <LiveField kind="dots" className="-z-10 [mask-image:radial-gradient(60%_75%_at_50%_50%,transparent_40%,#000)]" />
      <Container size="md" className="flex flex-col items-center text-center">
        <Kicker center>{content.eyebrow}</Kicker>
        <h2 className={`${H2} mt-4 max-w-2xl`}>{content.title}</h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-mute sm:text-base">{content.body}</p>
        <CtaButton className="mt-8 min-h-[50px] px-8 text-sm">
          {content.button} <ArrowRight className="size-4" aria-hidden="true" />
        </CtaButton>
      </Container>
    </Section>
  );
}

/** 10. A block of brand colour that widens to the full page as it is reached. */
export function CtaPro10({ content }: SectionProps<"cta">) {
  const ref = useScrollVar<HTMLDivElement>({ from: 0.95, over: 0.6 });
  return (
    <Section className="overflow-hidden">
      <div
        ref={ref}
        data-gsap-skip
        className="bg-accent py-20 text-accent-ink lg:py-28"
        style={{ clipPath: "inset(calc((1 - var(--p, 1)) * 28px) calc((1 - var(--p, 1)) * 12%) round calc((1 - var(--p, 1)) * 40px))" }}
      >
        <Container size="lg" className="flex flex-col items-center gap-7 text-center lg:flex-row lg:justify-between lg:text-left">
          <div className="max-w-2xl" style={{ transform: "translateY(calc((1 - var(--p, 1)) * 26px))" }}>
            <h2 className="rt-h text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-[2.75rem]">{content.title}</h2>
            <p className="mt-4 text-sm leading-relaxed sm:text-base">{content.body}</p>
          </div>
          <button
            type="button"
            onClick={scrollToForm}
            className={`group flex min-h-[56px] shrink-0 items-center gap-3 rounded-full bg-bg py-2 pl-7 pr-2 text-sm font-semibold text-ink transition-transform duration-300 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transition-none ${EASE}`}
          >
            {content.button}
            <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-ink transition-transform duration-300 group-hover:-rotate-45">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </button>
        </Container>
      </div>
    </Section>
  );
}

/* ── Topics 5, audience 5, outcomes 6, compare 5, agenda 6 ─────────────────── */

/** 5. Two lines of topics that slide past each other with the scroll, and rest when it does. */
export function TopicsPro5({ content }: SectionProps<"topics">) {
  const ref = useScrollVar<HTMLDivElement>({ from: 1, to: 0 });
  const half = Math.ceil(content.items.length / 2);
  const rows = [content.items.slice(0, half), content.items.slice(half)].filter((r) => r.length);
  return (
    <Section id="topics" className="overflow-hidden border-y border-hairline py-10">
      <h2 className="sr-only">{content.title}</h2>
      <div ref={ref} data-gsap-skip className="flex flex-col gap-3">
        {rows.map((row, r) => (
          <div key={r} className="flex w-max gap-3" style={{ transform: `translate3d(calc(${r ? "-20%" : "0%"} + (var(--p, 0.5) * ${r ? 18 : -18}%)), 0, 0)` }}>
            {[0, 1, 2, 3, 4].map((copy) => (
              <ul key={copy} aria-hidden={copy > 0 || undefined} className="flex shrink-0 gap-3">
                {row.map((t) => (
                  <li key={t} className={`whitespace-nowrap rounded-full border px-6 py-3 text-base font-medium sm:text-lg ${r ? "border-hairline bg-card text-ink" : "border-accent/40 bg-accent/10 text-ink"}`}>{t}</li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </Section>
  );
}

/** 5. One list at a time, behind a switch with a sliding thumb. */
export function AudiencePro5({ content }: SectionProps<"audience">) {
  const [fit, setFit] = useState(true);
  const items = fit ? content.fit : content.notFit;
  const Mark = fit ? Check : Minus;
  return (
    <Section id="for-you" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div data-gsap-skip>
          <div role="tablist" aria-label={content.title} className="relative mx-auto mt-10 grid max-w-xl grid-cols-2 rounded-full border border-hairline bg-card p-1.5">
            <span aria-hidden="true" className={`absolute inset-y-1.5 left-1.5 w-[calc(50%-6px)] rounded-full bg-accent transition-transform duration-500 motion-reduce:transition-none ${EASE} ${fit ? "" : "translate-x-full"}`} />
            {[true, false].map((side) => (
              <button
                key={String(side)}
                type="button"
                role="tab"
                aria-selected={fit === side}
                onClick={() => setFit(side)}
                className={`relative min-h-[46px] rounded-full px-3 text-sm font-semibold transition-colors ${fit === side ? "text-accent-ink" : "text-ink"}`}
              >
                {side ? content.fitLabel : content.notFitLabel}
              </button>
            ))}
          </div>
          <ul key={String(fit)} role="tabpanel" className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2">
            {items.map((item, i) => (
              <li key={item} className={`px-in ${CARD} flex gap-3.5 p-5 text-sm leading-relaxed text-ink`} style={{ animationDelay: `${i * 60}ms` }}>
                <Mark className={`mt-0.5 size-4 shrink-0 ${fit ? "text-accent" : "text-mute"}`} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

/** 6. Large lines that light up one after another as they cross the middle of the screen. */
export function OutcomesPro6({ content }: SectionProps<"outcomes">) {
  const [ref, active] = useCentredItem<HTMLUListElement>();
  return (
    <Section id="outcomes" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul ref={ref} data-gsap-skip className="mt-10 border-t border-hairline">
          {content.items.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.title} data-step={i} className="relative grid grid-cols-1 gap-3 border-b border-hairline py-8 md:grid-cols-12 md:items-center md:gap-8 lg:py-10">
                <span aria-hidden="true" className={`absolute -bottom-px left-0 h-0.5 w-full origin-left bg-accent transition-transform duration-700 motion-reduce:transition-none ${EASE} ${on ? "scale-x-100" : "scale-x-0"}`} />
                <h3 className={`rt-h flex items-center gap-4 text-xl font-semibold tracking-tight transition-[color,transform] duration-500 motion-reduce:transition-none sm:text-[1.75rem] md:col-span-6 ${EASE} ${on ? "text-ink md:translate-x-3" : "text-mute"}`}>
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${on ? "bg-accent text-accent-ink" : "bg-accent/10 text-accent"}`}>
                    <Icon name={item.icon} className="size-5" aria-hidden="true" />
                  </span>
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-mute sm:text-base md:col-span-6">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

/** 5. Each habit is struck out and replaced when it is reached; tap a row to compare again. */
export function ComparePro5({ content }: SectionProps<"compare">) {
  const n = content.rows.length;
  const [reached, setReached] = useState(n);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const ref = useScrollVar<HTMLUListElement>({ from: 0.8, to: 0.65, onChange: (p) => setReached(Math.round(p * n)) });
  return (
    <Section id="compare" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul ref={ref} data-gsap-skip className="mt-10 space-y-3">
          {content.rows.map((row, i) => {
            const after = flipped[i] ?? i < reached;
            return (
              <li key={row.topic}>
                <button
                  type="button"
                  aria-pressed={after}
                  onClick={() => setFlipped((f) => ({ ...f, [i]: !after }))}
                  className={`grid w-full grid-cols-1 items-center gap-3 rounded-[var(--radius-2xl,1rem)] border p-5 text-left transition-colors duration-500 md:grid-cols-12 md:gap-6 md:p-6 ${after ? "border-accent/60 bg-accent/10" : "border-hairline bg-card hover:border-hairline-strong"}`}
                >
                  <span className={`${H3} text-base md:col-span-3`}>{row.topic}</span>
                  <span className="text-sm leading-relaxed text-mute md:col-span-4">
                    <span className="mb-1 block text-xs font-semibold">{content.beforeLabel}</span>
                    <span className={`bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_55%] bg-no-repeat transition-[background-size] duration-700 motion-reduce:transition-none ${after ? "bg-[length:100%_1px]!" : ""}`}>{row.before}</span>
                  </span>
                  <span className={`text-sm leading-relaxed text-ink transition-[opacity,transform] duration-500 motion-reduce:transition-none md:col-span-5 ${EASE} ${after ? "" : "translate-x-3 opacity-60"}`}>
                    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Check className={`size-3.5 text-accent transition-transform duration-500 ${after ? "scale-100" : "scale-0"}`} aria-hidden="true" />
                      {content.afterLabel}
                    </span>
                    {row.after}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

/** 6. A slider to scrub through the session. */
export function AgendaPro6({ content }: SectionProps<"agenda">) {
  const [at, setAt] = useState(0);
  const last = content.items.length - 1;
  const item = content.items[at] ?? content.items[0];
  if (!item) return null;
  return (
    <Section id="agenda" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div data-gsap-skip className={`${CARD} mt-10 overflow-hidden`}>
          <div className="min-h-[210px] p-7 sm:min-h-[190px] sm:p-10" aria-live="polite">
            <div key={at} className="px-in grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="text-sm font-semibold text-accent-text md:col-span-3">{item.label}</div>
              <div className="md:col-span-9">
                <h3 className={`${H3} text-xl sm:text-2xl`}>{item.title}</h3>
                <p className="pro-measure mt-3 text-sm leading-relaxed text-mute sm:text-base">{item.body}</p>
              </div>
            </div>
          </div>
          <div className="border-t border-hairline bg-bg-alt px-7 py-6 sm:px-10">
            <input
              type="range"
              min={0}
              max={last}
              step={1}
              value={at}
              onChange={(e) => setAt(Number(e.target.value))}
              aria-label={content.title}
              aria-valuetext={`${item.label}: ${item.title}`}
              className="px-range block h-11 w-full cursor-pointer"
              style={{ "--fill": last ? `${(at / last) * 100}%` : "100%" } as CSSProperties}
            />
            <ol className="hidden justify-between gap-2 sm:flex">
              {content.items.map((it, i) => (
                <li key={it.title}>
                  <button type="button" onClick={() => setAt(i)} className={`min-h-[44px] rounded-lg px-1.5 text-xs font-medium transition-colors ${i === at ? "text-ink" : "text-mute hover:text-ink"}`}>
                    {it.label}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Navbars 12-13 ─────────────────────────────────────────────────────────── */

/** The section currently under the middle of the screen, among the navbar's own links. */
function useCurrentLink(links: PageContext["navLinks"]) {
  const [current, setCurrent] = useState("");
  const ids = links.map((l) => l.id).join(" ");
  useEffect(() => {
    if (!ids || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(e.target.id);
          else setCurrent((c) => (c === e.target.id ? "" : c));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.split(" ").forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ids]);
  return current;
}

const ICON_BUTTON = "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-hairline bg-card text-ink";

function MenuSheet({ ctx, label, onClose }: { ctx: PageContext; label: string; onClose: () => void }) {
  return (
    <div className="px-in absolute inset-x-3 top-full mt-2 rounded-3xl border border-hairline bg-card p-3 shadow-[var(--shadow-lg)] sm:inset-x-auto sm:right-6 sm:w-80">
      <nav aria-label="Sections menu" className="flex flex-col">
        {ctx.navLinks.map((l) => (
          <a key={l.id} href={`#${l.id}`} onClick={onClose} className="group flex min-h-[48px] items-center justify-between rounded-2xl px-4 text-sm font-medium text-ink hover:bg-bg-alt">
            {l.label}
            <ArrowRight className="size-4 -translate-x-2 text-accent opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
          </a>
        ))}
      </nav>
      <CtaButton
        className="mt-2 min-h-[48px] w-full text-sm"
        onClick={() => {
          onClose();
          scrollToForm();
        }}
      >
        {label}
      </CtaButton>
    </div>
  );
}

/** Closes an open menu on Escape and hands focus back to its button. */
function useEscape(open: boolean, close: () => void) {
  const button = useRef<HTMLButtonElement>(null);
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      latest.current();
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return button;
}

/** 12. A highlight glides between the links, and rests on the section being read. */
export function NavbarPro12({ content, ctx }: SectionProps<"navbar">) {
  const [open, setOpen] = useState(false);
  const current = useCurrentLink(ctx.navLinks);
  const list = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const button = useEscape(open, () => setOpen(false));

  const rest = (target?: HTMLElement | null) => {
    const el = pill.current;
    if (!el) return;
    const link = target ?? list.current?.querySelector<HTMLElement>("[aria-current]");
    el.style.opacity = link ? "1" : "0";
    if (!link) return;
    el.style.width = `${link.offsetWidth}px`;
    el.style.transform = `translateX(${link.offsetLeft}px)`;
  };
  useEffect(() => {
    rest();
  }, [current]);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo ctx={ctx} className="h-8" />
        {ctx.navLinks.length ? (
          <nav aria-label="Sections" className="hidden rounded-full border border-hairline bg-card p-1 lg:block">
            <div ref={list} className="relative flex" onPointerLeave={() => rest()}>
              <span ref={pill} aria-hidden="true" className={`absolute inset-y-0 left-0 w-0 rounded-full bg-accent/15 opacity-0 transition-[transform,width,opacity] duration-300 motion-reduce:transition-none ${EASE}`} />
              {ctx.navLinks.map((l) => (
                <a
                  key={l.id}
                  href={`#${l.id}`}
                  aria-current={l.id === current ? "true" : undefined}
                  onPointerEnter={(e) => rest(e.currentTarget)}
                  className={`relative flex min-h-[36px] items-center rounded-full px-4 text-[13px] font-medium transition-colors ${l.id === current ? "text-ink" : "text-mute hover:text-ink"}`}
                >
                  {l.label}
                </a>
              ))}
            </div>
          </nav>
        ) : null}
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[42px] px-5 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          {ctx.navLinks.length ? (
            <button ref={button} type="button" className={`${ICON_BUTTON} lg:hidden`} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
              {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          ) : null}
        </div>
      </div>
      {open ? <MenuSheet ctx={ctx} label={content.ctaLabel} onClose={() => setOpen(false)} /> : null}
    </header>
  );
}

/** 13. Three floating islands; the middle one names the section being read and opens the menu. */
export function NavbarPro13({ content, ctx }: SectionProps<"navbar">) {
  const [open, setOpen] = useState(false);
  const current = useCurrentLink(ctx.navLinks);
  const ring = useRef<SVGCircleElement>(null);
  const button = useEscape(open, () => setOpen(false));
  const island = "flex h-[52px] items-center rounded-full border border-hairline bg-card shadow-[var(--shadow)]";
  const label = ctx.navLinks.find((l) => l.id === current)?.label ?? "Menu";

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      ring.current?.style.setProperty("stroke-dashoffset", String(1 - (max > 0 ? Math.min(1, window.scrollY / max) : 0)));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      window.removeEventListener("scroll", queue);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <div className={`${island} min-w-0 px-4`}>
          <BrandLogo ctx={ctx} className="h-7" />
        </div>
        {ctx.navLinks.length ? (
          <button ref={button} type="button" aria-expanded={open} aria-label={open ? "Close menu" : `Open menu. Current section: ${label}`} onClick={() => setOpen((v) => !v)} className={`${island} gap-2.5 px-3 text-sm font-medium text-ink transition-colors hover:border-accent sm:pr-5`}>
            <svg viewBox="0 0 28 28" className="size-7 -rotate-90" aria-hidden="true">
              <circle cx="14" cy="14" r="11" fill="none" stroke="var(--hairline-strong)" strokeWidth="3" />
              <circle ref={ring} cx="14" cy="14" r="11" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1} />
            </svg>
            <span key={label} className="px-in hidden sm:inline">{open ? "Close" : label}</span>
          </button>
        ) : null}
        <div className={`${island} shrink-0 gap-1 pl-1.5 pr-1.5`}>
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] px-5 text-xs md:inline-flex">{content.ctaLabel}</CtaButton>
        </div>
      </div>
      {open ? <MenuSheet ctx={ctx} label={content.ctaLabel} onClose={() => setOpen(false)} /> : null}
    </header>
  );
}

/* ── Footers 7-8 ───────────────────────────────────────────────────────────── */

/** 7. The brand name set across the page; letters rise to meet the pointer. */
export function FooterPro7({ content, ctx }: SectionProps<"footer">) {
  const reduced = usePrefersReducedMotion();
  const letters = Array.from(ctx.brandName);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    for (const el of e.currentTarget.children as HTMLCollectionOf<HTMLElement>) {
      const r = el.getBoundingClientRect();
      const near = Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / 190);
      el.style.transform = `translateY(${(-near * near * 16).toFixed(1)}%)`;
      el.style.color = near > 0.55 ? "var(--accent-text, var(--accent))" : "";
    }
  };
  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    for (const el of e.currentTarget.children as HTMLCollectionOf<HTMLElement>) {
      el.style.transform = "";
      el.style.color = "";
    }
  };
  return (
    <footer className="overflow-hidden border-t border-hairline bg-bg pt-14">
      <Container>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <p className="rt-h max-w-md text-lg font-medium leading-snug text-ink">{content.tagline}</p>
          <SocialRow socialLinks={ctx.socialLinks} />
        </div>
        <p className="mt-8 border-t border-hairline pt-6 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
      </Container>
      <p className="sr-only">{ctx.brandName}</p>
      <div
        aria-hidden="true"
        data-gsap-skip
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="rt-h mt-10 flex justify-center whitespace-pre px-4 pb-4 font-semibold leading-none tracking-tight text-ink"
        style={{ fontSize: `clamp(1.5rem, ${Math.min(18, 138 / Math.max(6, letters.length)).toFixed(1)}vw, 13rem)` }}
      >
        {letters.map((char, i) => (
          <span key={i} className="inline-block transition-[transform,color] duration-300 ease-out">{char}</span>
        ))}
      </div>
    </footer>
  );
}

/** 8. Graph cells that light up along the pointer's path, behind a plain sign-off card. */
export function FooterPro8({ content, ctx }: SectionProps<"footer">) {
  return (
    <footer className="relative isolate overflow-hidden border-t border-hairline bg-bg px-4 py-14 sm:py-20">
      <LiveField kind="cells" className="-z-10" />
      <div className={`${CARD} mx-auto flex max-w-2xl flex-col items-center gap-4 p-7 text-center sm:p-10`}>
        <BrandLogo ctx={ctx} className="h-9" />
        <p className="text-sm leading-relaxed text-ink">{content.tagline}</p>
        <SocialRow socialLinks={ctx.socialLinks} center />
        <p className="border-t border-hairline pt-5 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
      </div>
    </footer>
  );
}
