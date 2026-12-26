import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Clock, Coins, Users, X } from "lucide-react";
import { Icon } from "@/components/ui/icons";
import { PROFILE_IMAGE } from "@/lib/logo-style";
import { deriveAccessibleTokens } from "@/lib/page-builder/contrast";
import { fillPlaceholders, type PlaceholderVars } from "@/lib/page-builder/resolve";
import type { ClubExtras } from "@/lib/page-builder/club";
import { DEFAULT_LANDING_ACCENT } from "@/lib/theme-utils";
import { LeadForm } from "../LeadForm";
import { ThemeToggle } from "../ThemeToggle";
import { MarketDesk } from "./MarketDesk";
import type { ResolvedPage } from "../page-context";

export interface ClubPageProps {
  resolved: Pick<ResolvedPage, "content" | "ctx">;
  extras: ClubExtras;
  vars: PlaceholderVars;
  primaryColor?: string;
  /** Hero with the sign-up form and a few cards, nothing else. */
  minimal?: boolean;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function themeStyle(primary: string | undefined): CSSProperties {
  const color = primary && HEX.test(primary) ? primary : DEFAULT_LANDING_ACCENT;
  const out: Record<string, string> = {};
  for (const mode of ["light", "dark"] as const) {
    const t = deriveAccessibleTokens(color, mode);
    out[`--club-accent-${mode}`] = t.accentUi;
    out[`--club-accent2-${mode}`] = t.accent2;
    out[`--club-ink-${mode}`] = t.accentInk;
    out[`--club-text-${mode}`] = t.accentText;
  }
  return out as CSSProperties;
}

/** `*words*` become the italic accent. */
function Title({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*([^*]+)\*/g).map((part, i) =>
        i % 2 ? (
          <em key={i} className="club-serif">
            {part}
          </em>
        ) : (
          part
        )
      )}
    </>
  );
}

const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>
);

function Heading({ n, eyebrow, title, subtitle }: { n: string; eyebrow: string; title: string; subtitle?: string }) {
  return (
    <header className="max-w-2xl">
      <p className="club-kicker">
        ({n}) — {eyebrow}
      </p>
      <h2 className="mt-4 text-3xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">
        <Title text={title} />
      </h2>
      {subtitle ? <p className="mt-4 text-base leading-relaxed text-mute sm:text-lg">{subtitle}</p> : null}
    </header>
  );
}

/** The partner's logo or profile photo, with their name when the image is not already a wordmark. */
function Brand({ ctx }: { ctx: ResolvedPage["ctx"] }) {
  if (ctx.logoUrl && ctx.logoStyle !== "profile") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={ctx.logoUrl} alt={ctx.brandName} className="h-8 w-auto max-w-[180px] object-contain" />;
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      {ctx.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ctx.logoUrl} alt="" className={`size-9 ${PROFILE_IMAGE}`} />
      ) : null}
      <span className="truncate text-lg font-bold tracking-tight text-ink">{ctx.brandName}</span>
    </span>
  );
}

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-accent-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

function Form({ resolved, extras }: Pick<ClubPageProps, "resolved" | "extras">) {
  const { ctx } = resolved;
  if (ctx.preview) {
    return (
      <div id="lead-form" className="rounded-3xl border border-hairline bg-card p-8 text-center text-sm text-mute">
        {extras.form.title} (disabled in preview)
      </div>
    );
  }
  return (
    <LeadForm
      partnerSlug={ctx.partnerSlug}
      telegramLink={ctx.telegramLink}
      whatsappLink={ctx.whatsappLink}
      copy={extras.form}
    />
  );
}

function Footer({ resolved, extras, minimal }: Pick<ClubPageProps, "resolved" | "extras" | "minimal">) {
  const { ctx } = resolved;
  const socials = Object.entries(ctx.socialLinks ?? {}).filter(([, url]) => Boolean(url));
  const link = "text-sm text-mute transition hover:text-ink";
  return (
    <footer className="border-t border-hairline bg-alt py-12">
      <Wrap className={`grid gap-10 ${minimal ? "md:grid-cols-[2fr_1fr]" : "md:grid-cols-[2fr_1fr_1fr]"}`}>
        <div id="risk">
          <Brand ctx={ctx} />
          <p className="mt-4 max-w-md text-xs leading-relaxed text-mute">
            {ctx.disclaimer} {ctx.brandName} provides education and analysis, not investment advice. Past calls, bias or
            trades do not guarantee future results. Never trade with money you cannot afford to lose.
          </p>
        </div>
        <nav aria-label="Legal" className="flex flex-col items-start gap-2">
          <p className="club-kicker">Legal</p>
          <Link href="/terms" className={link}>Terms of Service</Link>
          <Link href="/privacy" className={link}>Privacy Policy</Link>
          <a href="#risk" className={link}>Risk Disclaimer</a>
          <Link href="/contact" className={link}>Contact</Link>
        </nav>
        {!minimal && socials.length > 0 && (
          <nav aria-label="Social" className="flex flex-col items-start gap-2">
            <p className="club-kicker">Socials</p>
            {socials.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" className={`${link} capitalize`}>
                {name}
              </a>
            ))}
          </nav>
        )}
      </Wrap>
      <Wrap className="mt-10 flex flex-wrap items-center justify-between gap-2 text-xs text-faint">
        <span>
          © {new Date().getFullYear()} {ctx.brandName} · All rights reserved
        </span>
        <span>{extras.footerNote}</span>
      </Wrap>
    </footer>
  );
}

/** Server component: the fixed club layout. All wording arrives already filled with the partner's details. */
export function ClubPage({ resolved, extras: raw, vars, primaryColor, minimal = false }: ClubPageProps) {
  const extras = fillPlaceholders(raw, vars);
  const { content, ctx } = resolved;
  const { navbar, hero, features, offer, audience, testimonials, steps, cta, stats } = content;
  const voices = ctx.testimonials;

  const links = [
    { id: "edge", label: extras.nav.edge },
    { id: "room", label: extras.nav.room },
    { id: "why", label: extras.nav.why },
    ...(voices.length ? [{ id: "voices", label: extras.nav.voices }] : []),
    { id: "manifesto", label: extras.nav.manifesto },
  ];
  // Section numbers stay consecutive when "Voices" is absent.
  let count = 1;
  const num = () => String(++count).padStart(2, "0");

  const style = themeStyle(primaryColor);
  const header = (
    <div className="sticky top-3 z-40 px-3">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-hairline bg-card/90 py-2 pl-5 pr-2 shadow-sm backdrop-blur">
        <a href="#top" className="min-w-0">
          <Brand ctx={ctx} />
        </a>
        {!minimal && (
          <ul className="hidden items-center gap-6 lg:flex">
            {links.map((l) => (
              <li key={l.id}>
                <a href={`#${l.id}`} className="club-kicker transition hover:text-ink">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {!minimal && (
            <span className="hidden items-center gap-1.5 text-xs font-semibold text-up xl:flex">
              <span className="size-1.5 rounded-full bg-up" /> {extras.status}
            </span>
          )}
          <ThemeToggle />
          <a href="#lead-form" className={`${primaryBtn} px-4 py-2.5`}>
            {navbar.ctaLabel}
          </a>
        </div>
      </nav>
    </div>
  );

  const fontLink = (
    <link
      rel="stylesheet"
      precedence="default"
      href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&display=swap"
    />
  );

  if (minimal) {
    return (
      <div className="club min-h-screen bg-bg text-ink" style={style} data-page="minimal">
        {fontLink}
        {header}
        <main id="top">
          <section className="club-glow -mt-20 pb-14 pt-32">
            <Wrap className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="text-center lg:sticky lg:top-28 lg:text-left">
                {ctx.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ctx.logoUrl}
                    alt={ctx.brandName}
                    className={ctx.logoStyle === "profile" ? `mx-auto size-28 border-4 border-card shadow-lg lg:mx-0 ${PROFILE_IMAGE}` : "mx-auto max-h-24 w-auto max-w-[260px] object-contain lg:mx-0"}
                  />
                ) : null}
                <p className="club-kicker mt-6">{ctx.brandName} · {hero.badge}</p>
                <h1 className="mt-4 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
                  <Title text={hero.headline} />
                </h1>
                <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-mute sm:text-lg lg:mx-0">{hero.subheadline}</p>
                <p className="club-kicker mt-5">{extras.heroNote}</p>
              </div>
              <Form resolved={resolved} extras={extras} />
            </Wrap>
          </section>
          <section aria-label={features.eyebrow} className="pb-16">
            <Wrap>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {features.items.slice(0, 6).map((f) => (
                  <li key={f.title} className="rounded-3xl border border-hairline bg-card p-5">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent-text">
                      <Icon name={f.icon} className="size-5" />
                    </span>
                    <h2 className="mt-4 text-base font-bold">{f.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-mute">{f.body}</p>
                  </li>
                ))}
              </ul>
            </Wrap>
          </section>
        </main>
        <Footer resolved={resolved} extras={extras} minimal />
      </div>
    );
  }

  return (
    <div className="club min-h-screen bg-bg text-ink" style={style} data-page="club">
      {fontLink}
      {header}
      <main id="top">
        {/* 01 · hero */}
        <section className="club-glow -mt-20 pb-14 pt-32">
          <Wrap className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="club-kicker">(01) — {hero.badge}</p>
              <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
                <Title text={hero.headline} />
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-mute sm:text-lg">{hero.subheadline}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#lead-form" className={primaryBtn}>
                  {hero.mobileCta} <ArrowRight className="size-4" aria-hidden />
                </a>
                <a href="#edge" className="inline-flex items-center gap-2 rounded-full border border-hairline-strong px-6 py-3.5 text-sm font-semibold transition hover:bg-alt">
                  {extras.heroSecondary}
                </a>
              </div>
              <p className="club-kicker mt-4">{extras.heroNote}</p>
            </div>
            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <Form resolved={resolved} extras={extras} />
            </div>
            <div className="lg:col-start-1">
              <MarketDesk brandName={ctx.brandName} desk={extras.desk} />
            </div>
          </Wrap>
        </section>

        <section aria-label="At a glance" className="border-y border-hairline">
          <Wrap>
            <dl className="grid grid-cols-2 md:grid-cols-4">
              {stats.items.map((s) => (
                <div key={s.label} className="flex flex-col-reverse px-2 py-7 text-center">
                  <dt className="club-kicker mt-2">{s.label}</dt>
                  <dd className="text-3xl font-bold tracking-tight sm:text-4xl">{s.text}</dd>
                </div>
              ))}
            </dl>
          </Wrap>
        </section>

        <section id="edge" className="py-20">
          <Wrap>
            <Heading n={num()} eyebrow={features.eyebrow} title={features.title} subtitle={features.subtitle} />
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.items.map((f) => (
                <li key={f.title} className="rounded-3xl border border-hairline bg-card p-6 transition hover:-translate-y-1 hover:shadow-lg">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent text-accent-ink">
                    <Icon name={f.icon} className="size-5" />
                  </span>
                  <h3 className="mt-5 text-base font-bold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mute">{f.body}</p>
                </li>
              ))}
            </ul>
          </Wrap>
        </section>

        <section id="room" className="bg-alt py-20">
          <Wrap>
            <Heading n={num()} eyebrow={offer.eyebrow} title={offer.title} subtitle={offer.subtitle} />
            <div className="mt-12 grid gap-8 rounded-3xl border border-hairline bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <div className="flex items-center gap-4">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent-text">
                    <Coins className="size-6" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-xl font-bold tracking-tight sm:text-2xl">{extras.room.name}</h3>
                    <p className="club-kicker">{extras.room.tag}</p>
                  </div>
                </div>
                <p className="mt-5 text-base leading-relaxed text-mute">{extras.room.description}</p>
                <ul className="mt-6 space-y-3">
                  {offer.items.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm sm:text-base">
                      <Check className="mt-1 size-4 shrink-0 text-accent-text" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="self-start rounded-3xl border border-accent/20 bg-accent/5 p-6">
                <p className="club-kicker">Membership</p>
                <p className="mt-3 text-5xl font-bold tracking-tight">{offer.priceLabel}</p>
                <p className="club-kicker mt-2">{extras.room.priceCaption} · {offer.priceNote}</p>
                <p className="mt-5 flex items-center gap-2 text-sm">
                  <Clock className="size-4 shrink-0 text-accent-text" aria-hidden /> {extras.room.sessions}
                </p>
                <p className="club-kicker mt-2">{extras.room.markets}</p>
                <a href="#lead-form" className={`${primaryBtn} mt-6 w-full`}>
                  {offer.ctaLabel} <ArrowRight className="size-4" aria-hidden />
                </a>
              </div>
            </div>
          </Wrap>
        </section>

        <section id="why" className="py-20">
          <Wrap>
            <Heading n={num()} eyebrow={audience.eyebrow} title={audience.title} subtitle={audience.subtitle} />
            <div className="mt-12 grid gap-4 md:grid-cols-2">
              {[
                { label: audience.fitLabel, items: audience.fit, Mark: Check, tone: "bg-up/10 text-up" },
                { label: audience.notFitLabel, items: audience.notFit, Mark: X, tone: "bg-down/10 text-down" },
              ].map(({ label, items, Mark, tone }) => (
                <div key={label} className="rounded-3xl border border-hairline bg-card p-6 sm:p-8">
                  <h3 className="text-lg font-bold">{label}</h3>
                  <ul className="mt-5 space-y-4">
                    {items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-relaxed sm:text-base">
                        <span className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full ${tone}`}>
                          <Mark className="size-3.5" aria-hidden />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Wrap>
        </section>

        {voices.length > 0 && (
          <section id="voices" className="bg-alt py-20">
            <Wrap>
              <Heading n={num()} eyebrow={testimonials.eyebrow} title={testimonials.title} subtitle={testimonials.subtitle} />
              <ul className="mt-12 gap-4 sm:columns-2 lg:columns-3">
                {voices.map((t, i) => (
                  <li key={`${t.name}-${i}`} className="mb-4 break-inside-avoid rounded-3xl border border-hairline bg-card p-6">
                    <blockquote className="text-sm leading-relaxed sm:text-base">“{t.quote}”</blockquote>
                    <p className="mt-4 text-sm font-bold">{t.name}</p>
                    {t.role ? <p className="text-xs text-mute">{t.role}</p> : null}
                  </li>
                ))}
              </ul>
            </Wrap>
          </section>
        )}

        <section aria-label={extras.urgency.lead} className="bg-[#12101b] py-10 text-white">
          <Wrap className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10">
              <Users className="size-6" aria-hidden />
            </span>
            <div>
              <p className="text-2xl font-bold tracking-tight">{extras.urgency.lead}</p>
              <p className="mt-1 text-sm text-white/75">{extras.urgency.line}</p>
              <p className="text-sm text-white/55">{extras.urgency.next}</p>
            </div>
            <a href="#lead-form" className="ml-0 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#12101b] sm:ml-auto">
              {navbar.ctaLabel} <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </Wrap>
        </section>

        <section id="manifesto" className="py-20">
          <Wrap>
            <Heading n={num()} eyebrow={steps.eyebrow} title={steps.title} subtitle={steps.subtitle} />
            <ol className="mt-12 divide-y divide-hairline border-y border-hairline">
              {steps.items.map((s, i) => (
                <li key={s.title} className="grid gap-3 py-8 md:grid-cols-[6rem_1fr_1.4fr] md:items-baseline">
                  <span className="club-serif text-5xl">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="text-lg font-bold uppercase tracking-wide">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-mute sm:text-base">{s.body}</p>
                </li>
              ))}
            </ol>
          </Wrap>
        </section>

        <section aria-label={cta.eyebrow} className="club-glow border-t border-hairline py-24 text-center">
          <Wrap className="flex flex-col items-center">
            <p className="club-kicker">{cta.eyebrow}</p>
            <h2 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
              <Title text={cta.title} />
            </h2>
            <p className="mt-4 max-w-xl text-base text-mute sm:text-lg">{cta.body}</p>
            <a href="#lead-form" className={`${primaryBtn} mt-8 px-8 py-4 text-base`}>
              {cta.button} <ArrowRight className="size-5" aria-hidden />
            </a>
            <p className="club-kicker mt-4">{extras.heroNote}</p>
          </Wrap>
        </section>
      </main>
      <Footer resolved={resolved} extras={extras} />
    </div>
  );
}
