"use client";

import { EXAMPLE_POINTS, LINK_HOST } from "./content";
import { JoinButton } from "./Cta";
import { useName } from "./Name";
import { Candles, Phone } from "./Phone";

export function Hero() {
  const { name, setName, slug, link } = useName();
  const shown = name.trim() || "Your name";
  return (
    <section className="relative overflow-hidden bg-stone-canvas">
      <svg aria-hidden="true" className="pointer-events-none absolute -right-24 top-0 hidden h-full w-[62%] lg:block" viewBox="0 0 800 800" preserveAspectRatio="xMaxYMid slice" fill="none">
        <path d="M330 0H800V800H120Z" fill="#1d5fe0" /><path d="M560 0H800V800H350Z" fill="#1746a8" />
      </svg>
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.15fr_.85fr] lg:pb-24 lg:pt-16">
        <div>
          <h1 className="font-display text-[clamp(2.6rem,7vw,4.9rem)] font-medium leading-[.98] tracking-[-.04em] text-ink-black">Bring your audience. <span className="text-blue-signal">We handle the rest.</span></h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-warm-gray">Share one link. Our team builds, runs and sells. You earn a share of what your leads bring in.</p>
          <form className="mt-8 max-w-[34rem]" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="try-name" className="text-sm font-semibold text-ink-black">See your page with your name on it</label>
            <div className="mt-2 flex min-h-14 items-center rounded-2xl border border-stone-muted bg-pure-white pl-4 focus-within:border-blue-signal focus-within:ring-4 focus-within:ring-blue-signal/15">
              <span className="text-[15px] text-warm-gray max-sm:text-[13px]">{LINK_HOST}/</span>
              <input id="try-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 32))} placeholder="yourname" autoComplete="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent py-3 pr-4 text-[16px] font-semibold text-ink-black outline-none placeholder:font-normal placeholder:text-ash-gray" />
            </div>
          </form>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3" data-join-mark>
            <JoinButton place="hero" />
            <a href="#earnings" className="inline-flex min-h-11 items-center font-semibold text-blue-edge underline decoration-blue-signal/40 decoration-2 underline-offset-4 hover:decoration-blue-signal">Work out your share</a>
          </div>
          <p className="mt-4 text-sm text-warm-gray">Free to join. No setup cost.</p>
        </div>
        <div>
          <Phone url={link} label={`Preview of a partner page for ${shown}`}>
            <div className="p-5">
              <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-blue-signal font-display text-lg font-medium text-pure-white">{shown[0].toUpperCase()}</span><span className="truncate text-sm font-semibold text-ink-black">{shown}</span></div>
              <p className="mt-4 font-display text-[22px] font-medium leading-[1.08] tracking-tight text-ink-black">Learn Structured Chart Reading &amp; Risk Control Live</p>
              <div className="mt-3.5 rounded-2xl bg-blue-wash p-2.5"><Candles up="#1d5fe0" down="#c8d5ec" className="h-16 w-full" /></div>
              <ul className="mt-3.5 space-y-1.5 text-[12px] text-warm-gray">{EXAMPLE_POINTS.slice(0, 3).map((p) => <li key={p} className="flex items-center gap-2"><i className="size-1.5 rounded-full bg-gold" />{p}</li>)}</ul>
              <div className="mt-3.5 space-y-2"><p className="text-[12px] font-semibold text-ink-black">Reserve Your Free Seat</p><div className="h-9 rounded-lg border border-stone-border bg-stone-canvas" /><div className="h-9 rounded-lg border border-stone-border bg-stone-canvas" /><div className="grid h-10 place-items-center rounded-lg bg-blue-signal text-[13px] font-semibold text-pure-white">Join free</div></div>
            </div>
          </Phone>
          <p className="mt-4 text-center text-xs text-warm-gray lg:text-pure-white" aria-live="polite">{slug === "yourname" ? "Illustration of a partner page" : "Illustration. Your link is confirmed when you join."}</p>
        </div>
      </div>
    </section>
  );
}
