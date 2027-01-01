"use client";

import { BellRing, IndianRupee, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import Magnet from "@/components/ui/reactbits/Magnet";
import TiltedCard from "@/components/ui/reactbits/TiltedCard";
import { EXAMPLE_POINTS, HERO_WORDS, JOIN_PATH, LINK_HOST } from "./content";
import { JoinButton } from "./Cta";
import { HeroBackground } from "./LitBackground";
import { IconTile } from "./IconTile";
import { useName } from "./Name";
import { Candles, Phone } from "./Phone";

const FLOATS = [
  { icon: BellRing, mint: false, title: "New lead", body: "Sample lead A", at: "left-[-56px] top-[104px] sm:left-[-120px]" },
  { icon: IndianRupee, mint: true, title: "Your share: ₹1,000", body: "20% of a ₹5,000 payment", at: "right-[-52px] top-[276px] sm:right-[-112px]" },
  { icon: Send, mint: false, title: "Reminder sent", body: "In your Telegram", at: "left-[-50px] bottom-[64px] sm:left-[-132px]" },
];

export function Hero() {
  const { name, setName, slug, link } = useName();
  const router = useRouter();
  const shown = name.trim() || "Your name";
  return (
    <section className="relative isolate overflow-hidden bg-night text-pure-white">
      <HeroBackground />
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pb-36 pt-14 sm:px-8 lg:grid-cols-[1.15fr_.85fr] lg:pb-40 lg:pt-16">
        <div>
          <h1 className="font-display text-[clamp(2.6rem,7vw,4.9rem)] font-medium leading-[1.02] tracking-[-.04em]">
            Bring your audience. <span className="block">We handle <span className="whitespace-nowrap">the <span className="sr-only">rest.</span><span aria-hidden="true" className="word-reel hand text-mint"><span>{HERO_WORDS.map((w) => <span key={w}>{w}.</span>)}</span></span></span></span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-stone-muted">Share one link. Our team builds, runs and sells. You earn a share of what your leads bring in.</p>
          <form className="mt-8 max-w-[34rem]" onSubmit={(e) => { e.preventDefault(); router.push(JOIN_PATH); }}>
            <label htmlFor="try-name" className="text-sm font-semibold">See your page with your name on it</label>
            <div className="mt-2 flex min-h-14 items-center rounded-2xl glass pl-4 transition-shadow focus-within:border-mint focus-within:ring-4 focus-within:ring-mint/20">
              <span className="text-[15px] text-stone-muted max-sm:text-[13px]">{LINK_HOST}/</span>
              <input id="try-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 32))} placeholder="yourname" autoComplete="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent py-3 pr-4 text-[16px] font-semibold text-pure-white outline-none placeholder:font-normal placeholder:text-ash-gray" />
            </div>
          </form>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3" data-join-mark>
            <Magnet padding={48} magnetStrength={5}><JoinButton place="hero" tone="mint" /></Magnet>
            <a href="#earnings" className="inline-flex min-h-11 items-center font-semibold underline decoration-mint/50 decoration-2 underline-offset-4 transition-colors hover:decoration-mint">Work out your share</a>
          </div>
          <p className="mt-4 text-sm text-stone-muted">Free to join. No setup cost.</p>
        </div>
        <div className="relative mx-auto w-[272px]">
          <div aria-hidden="true" className="absolute -left-[178px] top-0 hidden -rotate-6 text-mint lg:block">
            <p className="hand text-[1.9rem] leading-[.95]">this could be<br />your page</p>
            <svg viewBox="0 0 70 34" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="absolute left-[112px] top-[36px] w-[54px]"><path d="M3 6c14 20 34 24 61 15M52 12l13 8-10 11" /></svg>
          </div>
          <TiltedCard containerWidth="272px" containerHeight="560px" imageWidth="272px" imageHeight="560px" radius={40} rotateAmplitude={9} scaleOnHover={1.02} glare={0.5} showTooltip={false} trackWindow className="mx-auto">
            <Phone url={link} label={`Preview of a partner page for ${shown}`}>
              <div className="p-5">
                <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-blue-signal font-display text-lg font-medium text-pure-white">{shown[0].toUpperCase()}</span><span className="truncate text-sm font-semibold text-ink-black">{shown}</span></div>
                <p className="mt-4 font-display text-[22px] font-medium leading-[1.08] tracking-tight text-ink-black">Learn Structured Chart Reading &amp; Risk Control Live</p>
                <div className="mt-3.5 rounded-2xl bg-blue-wash p-2.5"><Candles up="#1d5fe0" down="#c8d5ec" className="h-16 w-full" /></div>
                <ul className="mt-3.5 space-y-1.5 text-[12px] text-warm-gray">{EXAMPLE_POINTS.slice(0, 3).map((p) => <li key={p} className="flex items-center gap-2"><i className="size-1.5 rounded-full bg-blue-signal" />{p}</li>)}</ul>
                <div className="mt-3.5 space-y-2"><p className="text-[12px] font-semibold text-ink-black">Reserve Your Free Seat</p><div className="h-9 rounded-lg border border-stone-border bg-stone-canvas" /><div className="h-9 rounded-lg border border-stone-border bg-stone-canvas" /><div className="grid h-10 place-items-center rounded-lg bg-blue-signal text-[13px] font-semibold text-pure-white">Join free</div></div>
              </div>
            </Phone>
          </TiltedCard>
          <ul aria-hidden="true">
            {FLOATS.map((f, i) => <li key={f.title} className={`float-card hero-float absolute z-10 flex items-center gap-3 rounded-2xl p-2.5 pr-4 max-sm:scale-[.86] ${f.at}`} style={{ animationDelay: `${i * -2.1}s` }}><IconTile icon={f.icon} mint={f.mint} size="sm" /><span className="whitespace-nowrap text-[13px] leading-tight"><b className="block font-semibold text-pure-white">{f.title}</b><span className="text-stone-muted">{f.body}</span></span></li>)}
          </ul>
          <p className="mx-auto mt-5 w-fit whitespace-nowrap rounded-full bg-night/80 px-3.5 py-1.5 text-center text-xs text-pure-white" aria-live="polite">{slug === "yourname" ? "Illustration of a partner page, with sample data" : "Illustration. Your link is confirmed when you join."}</p>
        </div>
      </div>
    </section>
  );
}
