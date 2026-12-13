"use client";

import { useState } from "react";
import { ArrowRight, Check, Menu, X } from "lucide-react";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { ThemeToggle } from "../../ThemeToggle";
import { NavLinks } from "../../sections/navbar";
import type { SectionProps } from "../../sections/types";
import { BrandLogo, Container, CtaButton, Section, scrollToForm } from "../../sections/ui";
import { ACCENT_TEXT, CARD, Kicker, Monogram, ProBandHeader, SECTION_Y, SocialRow } from "./_shared";
import { Accordion } from "./faq-pro";
import { Claim, Price, Rows, Tick } from "./offer-pro";
import { Person } from "./testimonials-pro";

type Testimonials = SectionProps<"testimonials">;
type Offer = SectionProps<"offer">;
type Faq = SectionProps<"faq">;
type Cta = SectionProps<"cta">;
type Footer = SectionProps<"footer">;
type Nav = SectionProps<"navbar">;

const H2 = "rt-h text-[1.625rem] font-semibold leading-[1.18] tracking-tight text-ink sm:text-[2.125rem]";

/* ── Testimonials 6-9 (only ever the partner's own quotes) ─────────────────── */

/** 6. One large quote, names to switch between. */
export function TestimonialsPro6({ content, ctx }: Testimonials) {
  const [active, setActive] = useState(0);
  const t = ctx.testimonials[active] ?? ctx.testimonials[0];
  if (!t) return null;
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container size="md" className="text-center">
        <Kicker center>{content.eyebrow}</Kicker>
        <h2 className={`${H2} mt-4`}>{content.title}</h2>
        <blockquote className="mt-8 text-lg leading-relaxed text-ink sm:text-xl">{t.quote}</blockquote>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {ctx.testimonials.map((person, i) => (
            <button
              key={`${person.name}-${i}`}
              type="button"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`min-h-[44px] rounded-full border px-4 text-sm font-medium text-ink ${i === active ? "border-accent bg-accent/10" : "border-hairline"}`}
            >
              {person.name}
            </button>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 7. Ruled list with the speaker in a side column. */
export function TestimonialsPro7({ content, ctx }: Testimonials) {
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container size="lg">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 border-t border-hairline">
          {ctx.testimonials.map((t, i) => (
            <figure key={`${t.name}-${i}`} className="grid grid-cols-1 gap-4 border-b border-hairline py-7 md:grid-cols-12">
              <div className="md:col-span-4">
                <Person t={t} />
              </div>
              <blockquote className="text-base leading-relaxed text-ink md:col-span-8">{t.quote}</blockquote>
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 8. Swipeable row of cards. */
export function TestimonialsPro8({ content, ctx }: Testimonials) {
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4" tabIndex={0} aria-label={content.title}>
          {ctx.testimonials.map((t, i) => (
            <figure key={`${t.name}-${i}`} className={`${CARD} flex w-[82%] shrink-0 snap-start flex-col justify-between gap-6 p-6 sm:w-[22rem]`}>
              <blockquote className="text-sm leading-relaxed text-ink">{t.quote}</blockquote>
              <Person t={t} />
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/** 9. Sticky heading beside stacked quote cards. */
export function TestimonialsPro9({ content, ctx }: Testimonials) {
  return (
    <Section id="reviews" className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ProBandHeader align="left" className="lg:sticky lg:top-24" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          </div>
          <div className="space-y-4 lg:col-span-8">
            {ctx.testimonials.map((t, i) => (
              <figure key={`${t.name}-${i}`} className={`${CARD} p-7`}>
                <blockquote className="text-base leading-relaxed text-ink">{t.quote}</blockquote>
                <div className="mt-5">
                  <Person t={t} />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Offer 6-9 ─────────────────────────────────────────────────────────────── */

/** 6. Single centred pass card. */
export function OfferPro6({ content }: Offer) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container size="md">
        <div className={`${CARD} p-7 sm:p-10`}>
          <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
          <Rows items={content.items} className="mt-8 border-y border-hairline" />
          <div className="mt-8 flex flex-col items-center gap-5 text-center">
            <Price content={content} />
            <Claim label={content.ctaLabel} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 7. Numbered item cards with the price bar underneath. */
export function OfferPro7({ content }: Offer) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {content.items.map((item, i) => (
            <li key={item} className={`${CARD} p-5`}>
              <span className="text-xs font-semibold tabular-nums" style={ACCENT_TEXT}>{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-6 text-sm leading-relaxed text-ink">{item}</p>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-col gap-5 rounded-[var(--radius-2xl,1rem)] bg-accent/10 p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Price content={content} />
          <Claim label={content.ctaLabel} />
        </div>
      </Container>
    </Section>
  );
}

/** 8. Price on the left in an accent panel, inclusions on the right. */
export function OfferPro8({ content }: Offer) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container size="lg">
        <div className={`${CARD} grid grid-cols-1 overflow-hidden md:grid-cols-12`}>
          <div className="flex min-w-0 flex-col justify-between gap-10 bg-accent/10 p-8 md:col-span-5">
            <div>
              <Kicker>{content.eyebrow}</Kicker>
              <h2 className="rt-h mt-4 text-2xl font-semibold leading-tight tracking-tight text-ink">{content.title}</h2>
            </div>
            <Price content={content} />
          </div>
          <div className="p-8 md:col-span-7">
            <p className="text-sm leading-relaxed text-mute">{content.subtitle}</p>
            <Rows items={content.items} className="mt-4" />
            <Claim label={content.ctaLabel} className="mt-6 w-full" />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 9. Borderless two-column list with an inline action. */
export function OfferPro9({ content }: Offer) {
  return (
    <Section id="offer" className={SECTION_Y}>
      <Container size="md" className="text-center">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ul className="mt-10 grid grid-cols-1 gap-x-10 gap-y-4 text-left sm:grid-cols-2">
          {content.items.map((item) => (
            <li key={item} className="flex gap-3 text-sm text-ink">
              <Tick />
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col items-center gap-5 border-t border-hairline pt-8">
          <Price content={content} />
          <Claim label={content.ctaLabel} />
        </div>
      </Container>
    </Section>
  );
}

/* ── FAQ 6-8 ───────────────────────────────────────────────────────────────── */

/** 6. Numbered questions, all open, in one column. */
export function FaqPro6({ content, ctx }: Faq) {
  const items = content.items ?? ctx.faqs;
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="left" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <ol className="mt-10 space-y-8">
          {items.map((item, i) => (
            <li key={item.q} className="flex gap-5">
              <span className="text-sm font-semibold tabular-nums" style={ACCENT_TEXT}>{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0">
                <h3 className="rt-h text-base font-semibold text-ink">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{item.a}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/** 7. Centred accordion inside one panel, with a prompt to reserve. */
export function FaqPro7({ content, ctx }: Faq) {
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container size="md">
        <ProBandHeader align="center" eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className={`${CARD} mt-10 px-5 sm:px-8`}>
          <div className="[&>div]:border-t-0 [&>div>div:last-child]:border-b-0">
            <Accordion items={content.items ?? ctx.faqs} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 8. Question list on the left, chosen answer on the right. */
export function FaqPro8({ content, ctx }: Faq) {
  const items = content.items ?? ctx.faqs;
  const [active, setActive] = useState(0);
  const item = items[active] ?? items[0];
  return (
    <Section id="faq" className={SECTION_Y}>
      <Container>
        <ProBandHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="border-t border-hairline lg:col-span-5">
            {items.map((q, i) => (
              <button
                key={q.q}
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className={`block min-h-[52px] w-full border-b border-hairline px-3 py-3 text-left text-sm font-semibold ${i === active ? "bg-accent/10 text-ink" : "text-mute hover:text-ink"}`}
              >
                {q.q}
              </button>
            ))}
          </div>
          {item ? (
            <div className={`${CARD} self-start p-8 lg:col-span-7`} aria-live="polite">
              <h3 className="rt-h text-lg font-semibold text-ink">{item.q}</h3>
              <p className="pro-measure mt-3 text-base leading-relaxed text-mute">{item.a}</p>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

/* ── CTA 5-8 ───────────────────────────────────────────────────────────────── */

function Go({ label, className = "" }: { label: string; className?: string }) {
  return (
    <CtaButton className={`min-h-[48px] px-7 text-sm ${className}`.trim()}>
      {label} <ArrowRight className="size-4" aria-hidden="true" />
    </CtaButton>
  );
}

/** 5. Accent panel, centred. */
export function CtaPro5({ content }: Cta) {
  return (
    <Section className="py-16 lg:py-20">
      <Container size="lg">
        <div className="rounded-[var(--radius-3xl,1.5rem)] bg-accent/10 px-6 py-14 text-center sm:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={ACCENT_TEXT}>{content.eyebrow}</p>
          <h2 className={`${H2} mx-auto mt-4 max-w-2xl`}>{content.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-mute">{content.body}</p>
          <Go label={content.button} className="mt-7" />
        </div>
      </Container>
    </Section>
  );
}

/** 6. Ruled band: heading left, action right. */
export function CtaPro6({ content }: Cta) {
  return (
    <Section className={SECTION_Y}>
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <h2 className={H2}>{content.title}</h2>
            <p className="pro-measure mt-3 text-base leading-relaxed text-mute">{content.body}</p>
          </div>
          <div className="lg:col-span-4 lg:justify-self-end">
            <Go label={content.button} />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/** 7. Host card asking directly. */
export function CtaPro7({ content, ctx }: Cta) {
  return (
    <Section className="py-16 lg:py-20">
      <Container size="md">
        <div className={`${CARD} flex flex-col items-center gap-4 p-8 text-center sm:p-12`}>
          <Monogram name={ctx.mentorName} className="size-14 text-base" />
          <h2 className={H2}>{content.title}</h2>
          <p className="max-w-lg text-base leading-relaxed text-mute">{content.body}</p>
          <Go label={content.button} className="mt-2" />
          <p className="text-xs text-mute">Hosted by {ctx.mentorName}</p>
        </div>
      </Container>
    </Section>
  );
}

/** 8. Heading with a short checklist of what happens next. */
export function CtaPro8({ content, ctx }: Cta) {
  const next = ctx.archetype === "webinar" ? ["Fill in the form", "Receive the join link", "Attend and ask questions"] : getArchetypeWidgetBundle(ctx.archetype).deliverables.items.slice(0, 3).map((d) => d.title);
  return (
    <Section className={SECTION_Y}>
      <Container size="lg">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <Kicker>{content.eyebrow}</Kicker>
            <h2 className={`${H2} mt-4`}>{content.title}</h2>
            <p className="mt-3 text-base leading-relaxed text-mute">{content.body}</p>
          </div>
          <div className={`${CARD} self-center p-7`}>
            <ul className="space-y-3">
              {next.map((line) => (
                <li key={line} className="flex gap-3 text-sm text-ink">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            <Go label={content.button} className="mt-6 w-full" />
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ── Footer 4-6 ────────────────────────────────────────────────────────────── */

/** 4. Disclaimer first, brand line under a rule. */
export function FooterPro4({ content, ctx }: Footer) {
  return (
    <footer className="border-t border-hairline py-12">
      <Container size="lg">
        <p className="text-xs leading-relaxed text-mute">{ctx.disclaimer}</p>
        <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <BrandLogo ctx={ctx} className="h-8" />
          <p className="text-xs text-mute">{content.tagline}</p>
        </div>
      </Container>
    </footer>
  );
}

/** 5. Footer inside a soft card. */
export function FooterPro5({ content, ctx }: Footer) {
  return (
    <footer className="pb-8 pt-4">
      <Container>
        <div className={`${CARD} p-7 sm:p-10`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <BrandLogo ctx={ctx} className="h-8" />
              <p className="mt-2 max-w-sm text-sm text-mute">{content.tagline}</p>
            </div>
            <SocialRow socialLinks={ctx.socialLinks} />
          </div>
          <p className="mt-8 border-t border-hairline pt-6 text-[11px] leading-relaxed text-mute">{ctx.disclaimer}</p>
        </div>
      </Container>
    </footer>
  );
}

/** 6. Three columns: brand, on this page, notice. */
export function FooterPro6({ content, ctx }: Footer) {
  return (
    <footer className="border-t border-hairline bg-card/60 py-12">
      <Container>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <BrandLogo ctx={ctx} className="h-8" />
            <p className="mt-2 text-sm text-mute">{content.tagline}</p>
          </div>
          <nav aria-label="On this page" className="flex flex-col items-start gap-2 text-sm text-mute md:col-span-3">
            <NavLinks ctx={ctx} className="transition-colors hover:text-ink" />
          </nav>
          <p className="text-xs leading-relaxed text-mute md:col-span-5">{ctx.disclaimer}</p>
        </div>
      </Container>
    </footer>
  );
}

/* ── Navbar 3-5 ────────────────────────────────────────────────────────────── */

function useDrawer() {
  const [open, setOpen] = useState(false);
  return { open, toggle: () => setOpen((v) => !v), close: () => setOpen(false) };
}

function MenuButton({ open, toggle }: { open: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-hairline text-ink lg:hidden"
      aria-expanded={open}
      aria-label={open ? "Close navigation menu" : "Open navigation menu"}
      onClick={toggle}
    >
      {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
    </button>
  );
}

function Drawer({ content, ctx, close }: Nav & { close: () => void }) {
  return (
    <div className="border-t border-hairline bg-card px-4 py-3 lg:hidden">
      <nav aria-label="Mobile sections" className="flex flex-col gap-1">
        <NavLinks ctx={ctx} onNavigate={close} className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-bg-alt" />
      </nav>
      <CtaButton className="mt-2 min-h-[44px] w-full text-sm" onClick={() => { close(); scrollToForm(); }}>
        {content.ctaLabel}
      </CtaButton>
    </div>
  );
}

const LINKS = "hidden flex-wrap items-center justify-center gap-x-5 text-[13px] font-medium text-mute lg:flex";

/** 3. Brand and links together on the left. */
export function NavbarPro3({ content, ctx }: Nav) {
  const d = useDrawer();
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-bg/90 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-8">
          <BrandLogo ctx={ctx} className="h-8" />
          <nav aria-label="Sections" className={LINKS}>
            <NavLinks ctx={ctx} className="transition-colors hover:text-ink" />
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="hidden min-h-[40px] px-4 py-2 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
          <MenuButton open={d.open} toggle={d.toggle} />
        </div>
      </Container>
      {d.open ? <Drawer content={content} ctx={ctx} close={d.close} /> : null}
    </header>
  );
}

/** 4. Minimal: brand and one action, no links on desktop. */
export function NavbarPro4({ content, ctx }: Nav) {
  return (
    <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-md">
      <Container size="lg" className="flex h-16 items-center justify-between gap-4 border-b border-hairline">
        <div className="min-w-0">
          <BrandLogo ctx={ctx} className="h-8" />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <CtaButton className="min-h-[40px] px-4 py-2 text-xs">{content.ctaLabel}</CtaButton>
        </div>
      </Container>
    </header>
  );
}

/** 5. Floating square-cornered bar with divided actions. */
export function NavbarPro5({ content, ctx }: Nav) {
  const d = useDrawer();
  return (
    <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <header className="mx-auto max-w-7xl overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card/90 shadow-sm backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-4 px-4">
          <div className="min-w-0">
            <BrandLogo ctx={ctx} className="h-7" />
          </div>
          <nav aria-label="Sections" className={LINKS}>
            <NavLinks ctx={ctx} className="transition-colors hover:text-ink" />
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <CtaButton className="hidden min-h-[38px] px-4 py-1.5 text-xs sm:inline-flex">{content.ctaLabel}</CtaButton>
            <MenuButton open={d.open} toggle={d.toggle} />
          </div>
        </div>
        {d.open ? <Drawer content={content} ctx={ctx} close={d.close} /> : null}
      </header>
    </div>
  );
}
