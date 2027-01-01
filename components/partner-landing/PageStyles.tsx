"use client";

import { useState } from "react";
import { PAGE_CHANGES, PAGE_STYLES } from "./content";
import { Candles, Phone } from "./Phone";

/** The chosen page in front, the other two turned away behind it. */
const POSE = ["none", "translate3d(30%, 0, -220px) rotateY(-24deg)", "translate3d(-30%, 0, -220px) rotateY(24deg)"];

function StylePhone({ s }: { s: (typeof PAGE_STYLES)[number] }) {
  const dark = s.paper === "#0f1f3d";
  return (
    <Phone url="freecourselink.com/…" label={`Illustration of a partner page in the style of ${s.name}`}>
      <div className="h-full p-5" style={{ background: s.paper, color: s.text }}>
        <span className="inline-grid size-10 place-items-center font-display text-lg font-medium" style={{ background: s.color, color: s.ink, borderRadius: Math.min(s.radius, 20) }}>{s.name.replace("The ", "")[0]}</span>
        <p className="mt-5 font-display text-[30px] font-medium leading-none tracking-tight">{s.name}</p>
        <p className="mt-2 text-sm opacity-80">{s.tagline}</p>
        <Candles up={s.color} down={dark ? "#586883" : "#c8d5ec"} className="my-6 h-28 w-full" />
        <p className="text-xs font-semibold">Reserve Your Free Seat</p>
        {[0, 1].map((i) => <div key={i} className="mt-2 h-10 border" style={{ borderColor: dark ? "#586883" : "#c8d5ec", borderRadius: Math.min(s.radius, 20) }} />)}
        <div className="mt-2 grid h-11 place-items-center text-sm font-semibold" style={{ background: s.color, color: s.ink, borderRadius: Math.min(s.radius, 22) }}>Join free</div>
      </div>
    </Phone>
  );
}

export function PageStyles() {
  const [id, setId] = useState(PAGE_STYLES[0].id);
  return (
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_440px_1fr] lg:gap-8">
      <div className="order-2 lg:order-1">
        <p className="text-sm font-semibold text-ink-black" id="style-label">Try a style</p>
        <div role="group" aria-labelledby="style-label" className="mt-3 flex flex-col gap-2">
          {PAGE_STYLES.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)} className={`flex min-h-16 items-center gap-4 lift rounded-2xl !border-2 px-4 py-3 text-left transition-[border-color,transform] duration-200 active:scale-[.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-signal ${p.id === id ? "!border-blue-signal" : "hover:!border-stone-muted"}`}>
              <span aria-hidden="true" className="size-9 shrink-0" style={{ background: p.color, borderRadius: Math.min(p.radius, 18) }} />
              <span><span className="block font-semibold text-ink-black">{p.name}</span><span className="block text-sm text-warm-gray">{p.tagline}</span></span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-warm-gray">Made-up names, shown as illustrations.</p>
      </div>
      <div className="scene relative order-1 mx-auto h-[570px] w-full max-w-[440px] lg:order-2">
        {PAGE_STYLES.map((p, i) => {
          const at = (i - PAGE_STYLES.findIndex((x) => x.id === id) + PAGE_STYLES.length) % PAGE_STYLES.length;
          return <div key={p.id} aria-hidden={at !== 0} className="absolute inset-x-0 top-1 transition-[transform,filter] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none" style={{ transform: POSE[at], zIndex: 3 - at, filter: at ? "brightness(.86)" : "none" }}><StylePhone s={p} /></div>;
        })}
      </div>
      <div className="order-3">
        <p className="text-sm font-semibold text-ink-black">Ask us to change</p>
        <ul className="mt-3 divide-y divide-stone-muted/60">{PAGE_CHANGES.map((c) => <li key={c} className="py-3 text-ink-black">{c}</li>)}</ul>
      </div>
    </div>
  );
}
