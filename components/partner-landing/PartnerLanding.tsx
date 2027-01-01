import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { ForcedColorMode } from "@/components/landing/ForcedColorMode";
import SpotlightCard from "@/components/ui/reactbits/SpotlightCard";
import { SiteLogo } from "@/components/ui/SiteLogo";
import { DEAL, EXAMPLE_PAGE, EXAMPLE_POINTS, FAQ, FIT, JOIN_PATH, LEVERS, LINK_HOST, NOT_FIT, OUR_JOB, SETUP, TELEGRAM_POINTS, TELEGRAM_SAMPLES, WEEK, WORK, YOUR_JOB } from "./content";
import { JoinButton, StickyJoin } from "./Cta";
import { Earnings } from "./Earnings";
import { Hero } from "./Hero";
import { Journey } from "./Journey";
import { LinkKit } from "./LinkKit";
import { Motion } from "./Motion";
import { MyLink, NameProvider } from "./Name";
import { PageStyles } from "./PageStyles";
import { Candles } from "./Phone";
import { PortalPreview } from "./PortalPreview";
import { QR_PATH, QR_SIZE } from "./qr";

const NAV = [["#deal", "How it works"], ["#earnings", "Earnings"], ["#portal", "Portal"], ["#faq", "Questions"]];

function Section({ id, className = "", children }: { id?: string; className?: string; children: ReactNode }) {
  return <section id={id} className={`scroll-mt-16 ${className}`}><div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">{children}</div></section>;
}
function Title({ children, lead, className = "" }: { children: ReactNode; lead?: ReactNode; className?: string }) {
  return (
    <div data-reveal className={className}>
      <h2 className="max-w-3xl text-balance font-display text-[clamp(2rem,4.6vw,3.5rem)] font-medium leading-[1.03] tracking-[-.035em]">{children}</h2>
      {lead && <p className="mt-5 max-w-[38rem] text-lg leading-relaxed text-warm-gray">{lead}</p>}
    </div>
  );
}

export function PartnerLanding() {
  return (
    <NameProvider>
      <ForcedColorMode mode="light" />
      <div data-partner-landing className="partner-landing bg-pure-white text-ink-black">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink-black focus:px-5 focus:py-3 focus:text-pure-white">Skip to content</a>
        <header className="sticky top-0 z-50 border-b border-stone-border bg-pure-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
            <Link href="/" prefetch={false} aria-label="Free Course Link home" className="inline-flex min-h-11 items-center"><SiteLogo forceLight className="h-8" /></Link>
            <nav aria-label="On this page" className="hidden gap-7 text-sm font-medium text-warm-gray lg:flex">{NAV.map(([h, l]) => <a key={h} href={h} className="py-3 hover:text-ink-black">{l}</a>)}</nav>
            <div className="flex items-center gap-4"><Link href="/partner/login" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-medium text-warm-gray hover:text-ink-black">Sign in</Link><JoinButton place="header" size="sm" className="max-md:hidden" /></div>
          </div>
        </header>

        <main id="main">
          <Hero />

          <Section>
            <Title lead="People follow you and trust you. Turning that into income is where the extra work starts.">You already did the hard part.</Title>
            <ul className="mt-12 border-t border-stone-border">
              {WORK.map((w) => (
                <li key={w.task} className="grid gap-1 border-b border-stone-border py-5 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:gap-6">
                  <span className="relative justify-self-start font-display text-2xl font-medium tracking-tight sm:text-3xl">{w.task}<i data-strike aria-hidden="true" className="absolute inset-x-0 top-[55%] h-[3px] origin-left bg-gold" /></span>
                  <span className="text-warm-gray">{w.effort}</span>
                  <span className="text-sm font-semibold text-blue-edge">We do this</span>
                </li>
              ))}
            </ul>
            <p data-reveal className="mt-8 text-lg font-medium">Your followers, channel and style stay yours.</p>
          </Section>

          <Section id="deal" className="bg-stone-canvas">
            <Title lead="Only the first part is your job.">The deal has three parts.</Title>
            <div data-stagger className="mt-12 grid gap-4 lg:grid-cols-3">
              {DEAL.map((d, i) => (
                <div key={d.title}>
                  <SpotlightCard theme={i === 0 ? "dark" : "light"} spotlightColor={i === 0 ? "#f2b33d" : undefined} style={i === 0 ? ({ "--spotlight-card-surface": "#0f1f3d" } as React.CSSProperties) : undefined} className={`flex h-full min-h-64 flex-col rounded-3xl p-7 ${i === 0 ? "text-pure-white" : ""}`}>
                    <p className={`text-sm font-semibold ${i === 0 ? "text-gold" : "text-blue-edge"}`}>{["Your part", "Our part", "Your reward"][i]}</p>
                    <h3 className="mt-3 font-display text-3xl font-medium tracking-tight">{d.title}</h3>
                    <p className={`mt-3 text-lg leading-snug ${i === 0 ? "text-stone-muted" : "text-warm-gray"}`}>{d.body}</p>
                    <p className="mt-auto pt-6 font-medium">{d.detail}</p>
                  </SpotlightCard>
                </div>
              ))}
            </div>
          </Section>

          <Section>
            <Title>Two jobs for you. Eight for us.</Title>
            <div className="mt-12 grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-14">
              <div>
                <p className="flex items-baseline gap-3"><span data-count={YOUR_JOB.length} className="font-display text-7xl font-medium tracking-tighter text-blue-signal tabular-nums">{YOUR_JOB.length}</span><span className="text-lg font-semibold">You</span></p>
                <ul className="mt-4 space-y-4">{YOUR_JOB.map((j) => <li key={j.title} className="rounded-2xl bg-[#fdf3dd] p-5"><p className="text-lg font-semibold">{j.title}</p><p className="text-warm-gray">{j.body}</p></li>)}</ul>
                <p className="mt-5 text-warm-gray">No website, no sales calls, no daily posting.</p>
              </div>
              <div>
                <p className="flex items-baseline gap-3"><span data-count={OUR_JOB.length} className="font-display text-7xl font-medium tracking-tighter text-blue-signal tabular-nums">{OUR_JOB.length}</span><span className="text-lg font-semibold">The FCL team</span></p>
                <ul data-stagger className="mt-4 grid gap-x-8 sm:grid-cols-2">{OUR_JOB.map((j) => <li key={j.title} className="border-t border-stone-border py-4"><p className="text-lg font-semibold">{j.title}</p><p className="text-warm-gray">{j.body}</p></li>)}</ul>
              </div>
            </div>
          </Section>

          <Section className="bg-blue-wash">
            <Title lead="Your name, logo, colour, tagline and story, on a page made for phones. The sign-up form is built in, and every registration is tagged to you.">A page that looks like yours, not ours.</Title>
            <div className="mt-14"><PageStyles /></div>
            <div data-reveal className="mt-14 grid gap-6 rounded-3xl bg-pure-white p-7 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="font-semibold text-blue-edge">A live partner page</p>
                <p className="mt-2 max-w-2xl font-display text-2xl font-medium leading-tight tracking-tight sm:text-3xl">Learn Structured Chart Reading &amp; Risk Control Live</p>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-warm-gray">{EXAMPLE_POINTS.map((p) => <li key={p} className="flex items-center gap-2"><Check aria-hidden="true" className="size-4 text-blue-signal" />{p}</li>)}</ul>
              </div>
              <a href={EXAMPLE_PAGE} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-blue-signal px-4 text-sm font-semibold sm:px-6 sm:text-base text-blue-edge transition-colors hover:bg-blue-signal hover:text-pure-white">{LINK_HOST}{EXAMPLE_PAGE}</a>
            </div>
            <p className="mt-6 text-warm-gray">After signing up, your leads are sent to your Telegram.</p>
          </Section>

          <Section>
            <Title lead="You do not need new content. Add the link to what you already post.">Put your link where people already look.</Title>
            <div className="mt-12"><LinkKit /></div>
          </Section>

          <section className="bg-ink-black text-pure-white"><Journey /></section>

          <Section className="bg-stone-canvas">
            <div className="grid gap-14 lg:grid-cols-[1fr_.85fr] lg:items-center">
              <div>
                <Title lead="Daily posts, market updates and class reminders, under your name.">Your Telegram stays active, even when you are busy.</Title>
                <dl data-stagger className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">{TELEGRAM_POINTS.map((p) => <div key={p.title}><dt className="text-lg font-semibold">{p.title}</dt><dd className="mt-1 leading-relaxed text-warm-gray">{p.body}</dd></div>)}</dl>
              </div>
              <figure>
                <div className="rounded-3xl bg-blue-signal p-5 sm:p-7">
                  <p className="text-center text-sm font-semibold text-pure-white">Your channel</p>
                  <ul data-stagger className="mt-5 space-y-3">{TELEGRAM_SAMPLES.map((m) => <li key={m.time} className="max-w-[92%] rounded-2xl rounded-bl-md bg-pure-white p-4">{m.chart && <div className="mb-3 rounded-xl bg-blue-wash p-3"><Candles up="#1d5fe0" down="#8593ab" className="h-24 w-full" /></div>}<p className="leading-relaxed">{m.text}</p><p className="mt-1 text-right text-xs text-warm-gray">{m.time}</p></li>)}</ul>
                </div>
                <figcaption className="mt-3 text-center text-sm text-warm-gray">Sample messages</figcaption>
              </figure>
            </div>
          </Section>

          <Section id="earnings">
            <Title lead="Paying leads × the amount each one pays × your share.">What could your link bring in?</Title>
            <div className="mt-12"><Earnings /></div>
          </Section>

          <Section className="bg-stone-canvas">
            <Title>Three things grow your earnings.</Title>
            <div data-stagger className="mt-12 grid gap-10 lg:grid-cols-3">{LEVERS.map((l) => <div key={l.title} className="border-t-4 border-blue-signal pt-5"><p className="text-sm font-semibold text-blue-edge">{l.who}</p><h3 className="mt-1 font-display text-2xl font-medium tracking-tight">{l.title}</h3><ul className="mt-4 space-y-2 text-warm-gray">{l.items.map((i) => <li key={i}>{i}</li>)}</ul></div>)}</div>
            <p data-reveal className="mt-14 max-w-3xl text-balance font-display text-2xl font-medium leading-snug tracking-tight text-blue-edge sm:text-3xl">One good reel can keep bringing sign-ups long after you post it.</p>
          </Section>

          <Section id="portal">
            <Title lead="Every lead, matched to real payments: who paid, for what and when. Phone numbers stay partly hidden.">See it all in your own portal.</Title>
            <div data-reveal className="mt-12"><PortalPreview /></div>
          </Section>

          <Section className="bg-blue-wash">
            <Title lead="Your page goes live as soon as the form is filled in.">Five steps to set up.</Title>
            <ol data-stagger className="mt-12 grid gap-4 md:grid-cols-6">{SETUP.map((s, i) => <li key={s.title} className={`rounded-3xl bg-pure-white p-6 ${i === 0 ? "md:col-span-4" : i < 3 ? "md:col-span-2" : i === 3 ? "md:col-span-2" : "md:col-span-2"}`}><span className="font-display text-xl font-medium text-blue-signal">{i + 1}</span><h3 className="mt-2 text-xl font-semibold">{s.title}</h3><p className="mt-1 leading-relaxed text-warm-gray">{s.body}</p></li>)}</ol>
            <div className="mt-10"><JoinButton place="setup">Create your page</JoinButton></div>
          </Section>

          <Section>
            <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
              <Title lead="One small thing a day." className="lg:sticky lg:top-28 lg:self-start">Your first seven days</Title>
              <ol className="relative pl-10">
                <i aria-hidden="true" className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-stone-border" /><i data-week-line aria-hidden="true" className="absolute bottom-3 left-[11px] top-3 w-0.5 origin-top bg-gold" />
                {WEEK.map((d, i) => <li key={d.title} className="relative pb-9 last:pb-0"><i aria-hidden="true" className="absolute -left-10 top-1 size-6 rounded-full border-4 border-gold bg-pure-white" /><p className="text-sm font-semibold text-blue-edge">Day {i + 1}</p><h3 className="font-display text-2xl font-medium tracking-tight">{d.title}</h3><p className="mt-1 text-lg text-warm-gray">{d.body}</p></li>)}
              </ol>
            </div>
          </Section>

          <Section className="bg-stone-canvas">
            <Title lead="Follower count matters less than trust.">Is this right for you?</Title>
            <div className="mt-12 grid gap-4 lg:grid-cols-2">
              <div className="rounded-3xl bg-pure-white p-7 sm:p-9"><h3 className="text-xl font-semibold">A good fit</h3><ul className="mt-5 space-y-4">{FIT.map((t) => <li key={t} className="flex gap-3 text-lg leading-snug"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blue-signal" />{t}</li>)}</ul></div>
              <div className="rounded-3xl border border-stone-muted p-7 sm:p-9"><h3 className="text-xl font-semibold">Not for you if</h3><ul className="mt-5 space-y-4">{NOT_FIT.map((t) => <li key={t} className="flex gap-3 text-lg leading-snug text-warm-gray"><X aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{t}</li>)}</ul></div>
            </div>
          </Section>

          <Section id="faq">
            <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
              <Title>Questions creators ask</Title>
              <div className="border-t border-stone-border">{FAQ.map((f) => (
                <details key={f.q} className="group border-b border-stone-border">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-blue-signal [&::-webkit-details-marker]:hidden">{f.q}<Plus aria-hidden="true" className="size-5 shrink-0 text-blue-signal transition-transform duration-300 group-open:rotate-45" /></summary>
                  <p className="max-w-[38rem] pb-6 text-lg leading-relaxed text-warm-gray">{f.a}</p>
                </details>
              ))}</div>
            </div>
          </Section>

          <section className="bg-ink-black text-pure-white">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_auto] lg:py-32">
              <div data-reveal>
                <h2 className="font-display text-[clamp(2.6rem,7vw,5rem)] font-medium leading-[.98] tracking-[-.045em]">Your link could be live today.</h2>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-muted">Fill in one form and your page is ready to share.</p>
                <p className="mt-6 font-display text-xl font-medium text-gold sm:text-2xl"><MyLink /></p>
                <div className="mt-8" data-join-mark><JoinButton place="final" /></div>
                <p className="mt-4 text-sm text-stone-muted">Free to join. No setup cost.</p>
              </div>
              <figure className="hidden text-center md:block">
                <div className="rounded-3xl bg-pure-white p-4"><svg role="img" aria-label={`QR code to ${LINK_HOST}${JOIN_PATH}`} viewBox={`-4 -4 ${QR_SIZE + 8} ${QR_SIZE + 8}`} shapeRendering="crispEdges" className="size-52"><path d={QR_PATH} fill="#0f1f3d" /></svg></div>
                <figcaption className="mt-4 text-sm text-stone-muted">Scan to join on your phone</figcaption>
              </figure>
            </div>
          </section>
        </main>
        <footer className="bg-ink-black pb-28 text-stone-muted md:pb-0"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 border-t border-pure-white/15 px-5 py-8 text-sm sm:px-8"><SiteLogo forceDark className="h-7" /><nav aria-label="Footer" className="flex flex-wrap gap-x-6">{[["/privacy", "Privacy"], ["/terms", "Terms"], ["/contact", "Contact"]].map(([h, l]) => <Link key={h} href={h} prefetch={false} className="inline-flex min-h-11 items-center hover:text-pure-white">{l}</Link>)}</nav></div></footer>
        <StickyJoin />
        <Motion />
      </div>
    </NameProvider>
  );
}
