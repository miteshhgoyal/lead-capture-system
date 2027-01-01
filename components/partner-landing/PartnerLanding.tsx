import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { ForcedColorMode } from "@/components/landing/ForcedColorMode";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SITE_TYPE } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/SiteHeader";
import { EXAMPLE_PAGE, EXAMPLE_POINTS, FAQ, JOIN_PATH, LINK_HOST, OUR_JOB } from "./content";
import { JoinButton, StickyJoin } from "./Cta";
import { Deal } from "./Deal";
import { Earnings } from "./Earnings";
import { Hero } from "./Hero";
import { Journey } from "./Journey";
import { Motion } from "./Motion";
import { MyLink, NameProvider } from "./Name";
import { PageStyles } from "./PageStyles";
import { PortalPreview } from "./PortalPreview";
import { QR_PATH, QR_SIZE } from "./qr";
import { Toolkit } from "./Toolkit";

/** `soft` and `night` sections are raised panels with their own light; plain ones are the white page between them. */
function Section({ id, tone = "plain", children }: { id?: string; tone?: "plain" | "soft"; children: ReactNode }) {
  return <section id={id} className={`scroll-mt-16 overflow-x-clip ${tone === "soft" ? "soft mx-2 rounded-[36px] sm:mx-4 lg:rounded-[56px]" : ""}`}><div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 lg:py-24">{children}</div></section>;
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
      <div data-partner-landing className={`${SITE_TYPE} partner-landing bg-pure-white text-ink-black`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink-black focus:px-5 focus:py-3 focus:text-pure-white">Skip to content</a>
        <SiteHeader />

        <main id="main">
          <Hero />
          <div aria-hidden="true" className="relative z-10 -mt-20 h-60 overflow-x-clip bg-[linear-gradient(180deg,transparent_33%,#fff_33%)] sm:h-72">
            {[OUR_JOB, [...OUR_JOB].reverse()].map((row, i) => <div key={i} className={`ribbon absolute top-10 py-4 sm:py-5 ${i ? "rotate-[3deg] bg-[linear-gradient(180deg,#8ff5d4,#4be3b6_55%,#33cfa1)] text-night" : "-rotate-[3deg] bg-[linear-gradient(180deg,#4d8bff,#1d5fe0_55%,#174fc2)] text-pure-white"}`}><p data-marquee={i ? 1 : -1} className={`whitespace-nowrap font-display text-2xl font-medium tracking-tight sm:text-4xl ${i ? "-ml-[40vw]" : ""}`}>{[...row, ...row, ...row].map((j, n) => <span key={n} className="mr-8 sm:mr-14">{j.title}</span>)}</p></div>)}
          </div>

          <Section id="deal" tone="soft">
            <Title lead="Only the first part is your job.">The deal has three parts.</Title>
            <Deal />
          </Section>

          <Section>
            <Title lead="Your name, logo, colour, tagline and story, on a page made for phones. The sign-up form is built in, and every registration is tagged to you.">A page that looks like yours, not ours.</Title>
            <div className="mt-14"><PageStyles /></div>
            <div data-reveal className="mt-14 grid gap-6 lift rounded-3xl p-7 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="font-semibold text-blue-edge">A live partner page</p>
                <p className="mt-2 max-w-2xl font-display text-2xl font-medium leading-tight tracking-tight sm:text-3xl">Learn Structured Chart Reading &amp; Risk Control Live</p>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-warm-gray">{EXAMPLE_POINTS.map((p) => <li key={p} className="flex items-center gap-2"><Check aria-hidden="true" className="size-4 text-blue-signal" />{p}</li>)}</ul>
              </div>
              <a href={EXAMPLE_PAGE} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-blue-signal px-4 text-sm font-semibold sm:px-6 sm:text-base text-blue-edge transition-colors hover:bg-blue-signal hover:text-pure-white">{LINK_HOST}{EXAMPLE_PAGE}</a>
            </div>
          </Section>

          <section className="night mx-2 rounded-[36px] text-pure-white shadow-[inset_0_1.5px_0_rgba(255,255,255,.16)] sm:mx-4 lg:rounded-[56px]"><Journey /></section>

          <Section id="earnings">
            <Title lead="Paying leads × the amount each one pays × your share.">What could your link bring in?</Title>
            <div className="mt-12"><Earnings /></div>
          </Section>

          <Section tone="soft">
            <Title lead="Pick one and look around.">Everything you need to start.</Title>
            <div className="mt-10"><Toolkit /></div>
          </Section>

          <Section id="portal">
            <Title lead="Every lead, matched to real payments: who paid, for what and when. Phone numbers stay partly hidden.">See it all in your own portal.</Title>
            <div data-reveal className="mt-12"><PortalPreview /></div>
          </Section>

          <Section id="faq">
            <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
              <Title>Questions creators ask</Title>
              <div className="space-y-3">{FAQ.map((f) => (
                <details key={f.q} className="lift group rounded-2xl px-5 sm:px-6">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-blue-signal [&::-webkit-details-marker]:hidden">{f.q}<Plus aria-hidden="true" className="size-5 shrink-0 text-blue-signal transition-transform duration-300 group-open:rotate-45" /></summary>
                  <p className="max-w-[38rem] pb-5 text-lg leading-relaxed text-warm-gray">{f.a}</p>
                </details>
              ))}</div>
            </div>
          </Section>

          <section data-join-mark className="night relative mt-4 overflow-hidden rounded-t-[36px] text-pure-white lg:rounded-t-[56px]">
            <div aria-hidden="true" className="grid-floor absolute inset-0" />
            <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_auto] lg:py-28">
              <div data-reveal>
                <h2 className="font-display text-[clamp(2.6rem,7vw,5rem)] font-medium leading-[.98] tracking-[-.045em]">Your link could be live <span className="hand text-mint">today.</span></h2>
                <p className="mt-9 text-xl font-semibold text-mint sm:text-2xl"><MyLink /></p>
                <div className="mt-8"><JoinButton place="final" tone="mint">Build your page</JoinButton></div>
                <p className="mt-4 text-sm text-stone-muted">Free to join. No setup cost.</p>
              </div>
              <figure className="hidden text-center lg:block">
                <div className="rounded-[32px] bg-pure-white p-5 shadow-[0_2px_0_#c8d5ec,0_50px_80px_-20px_rgba(2,8,26,.9)]"><svg role="img" aria-label={`QR code to ${LINK_HOST}${JOIN_PATH}`} viewBox={`-2 -2 ${QR_SIZE + 4} ${QR_SIZE + 4}`} shapeRendering="crispEdges" className="size-44"><path d={QR_PATH} fill="#071330" /></svg></div>
                <figcaption className="mt-4 text-sm text-stone-muted">Scan to join on your phone</figcaption>
              </figure>
            </div>
          </section>
        </main>
        <SiteFooter className="pb-20 md:pb-0" />
        <StickyJoin />
        <Motion />
      </div>
    </NameProvider>
  );
}
