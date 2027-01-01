"use client";

import { useEffect, useRef, useState } from "react";
import { JOURNEY } from "./content";

/** Large screens: the block stays in view (CSS sticky) while scrolling walks through the steps. Elsewhere it is a plain list. */
export function Journey() {
  const [at, setAt] = useState(JOURNEY.length - 1); // all lit until scrolling drives it
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Motion.tsx reports the scroll progress; without it every step simply stays readable.
    const el = root.current!;
    const on = (e: Event) => setAt(Math.min(JOURNEY.length - 1, Math.floor((e as CustomEvent<number>).detail * JOURNEY.length)));
    el.addEventListener("journey", on);
    return () => el.removeEventListener("journey", on);
  }, []);
  const jump = (i: number) => {
    setAt(i);
    const el = root.current!;
    const room = el.offsetHeight - window.innerHeight;
    if (room > 100) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + room * ((i + 0.5) / JOURNEY.length), behavior: "smooth" });
  };
  return (
    <div ref={root} data-journey className="lg:motion-safe:h-[300vh]">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:motion-safe:sticky lg:motion-safe:top-0 lg:motion-safe:flex lg:motion-safe:min-h-screen lg:motion-safe:flex-col lg:motion-safe:justify-center lg:py-24">
        <h2 className="max-w-3xl font-display text-[clamp(2rem,4.6vw,3.5rem)] font-medium leading-[1.03] tracking-[-.035em]">From one tap to your share</h2>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
          <ol className="relative">
            {JOURNEY.map((s, i) => (
              <li key={s.verb} className={`border-l-2 transition-colors duration-500 ${i <= at ? "border-gold" : "border-pure-white/20"}`}>
                <button type="button" onClick={() => jump(i)} aria-current={i === at ? "step" : undefined} className="block w-full rounded-r-xl py-3.5 pl-6 text-left focus-visible:outline-2 focus-visible:outline-gold">
                  <span className={`font-display text-2xl font-medium tracking-tight transition-colors duration-500 ${i === at ? "text-gold" : "text-pure-white"}`}>{s.verb}</span>
                  <span className="mt-1 block text-stone-muted">{s.body} {s.you || s.us}</span>
                </button>
              </li>
            ))}
          </ol>
          <figure>
            <svg viewBox="0 0 440 380" role="img" aria-label="Funnel drawing with five steps: click, register, learn, enrol, earn. It shows the order only, not conversion rates." className="w-full">
              {JOURNEY.map((s, i) => {
                const w = 420 - i * 62, n = 420 - (i + 1) * 62, y = i * 76, on = i <= at;
                return <g key={s.verb} className="transition-opacity duration-500" opacity={on ? 1 : 0.35}><path d={`M${220 - w / 2} ${y}H${220 + w / 2}L${220 + n / 2} ${y + 70}H${220 - n / 2}Z`} fill={i === 4 ? "#f2b33d" : "#1d5fe0"} /><text x="220" y={y + 41} textAnchor="middle" fontSize="17" fontWeight="600" fill={i === 4 ? "#0f1f3d" : "#ffffff"}>{["Click", "Register", "Learn", "Enrol", "Earn"][i]}</text></g>;
              })}
            </svg>
            <figcaption className="mt-4 text-center text-sm text-stone-muted">Shows the order of steps, not conversion rates.</figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}
