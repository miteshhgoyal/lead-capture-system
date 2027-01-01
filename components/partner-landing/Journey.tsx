"use client";

import { useEffect, useRef, useState } from "react";
import { JOURNEY } from "./content";

/** The steps light up as the block scrolls in, and follow the pointer or a tap after that. */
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
  return (
    <div ref={root} data-journey className="relative">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="max-w-3xl font-display text-[clamp(2rem,4.6vw,3.5rem)] font-medium leading-[1.03] tracking-[-.035em]">From one tap to your share</h2>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
          <ol className="relative">
            {JOURNEY.map((s, i) => (
              <li key={s.verb} className={`border-l-2 transition-colors duration-500 ${i <= at ? "border-mint" : "border-pure-white/20"}`}>
                <button type="button" onClick={() => setAt(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setAt(i); }} aria-current={i === at ? "step" : undefined} className="block w-full rounded-r-xl py-3.5 pl-6 text-left focus-visible:outline-2 focus-visible:outline-mint">
                  <span className={`font-display text-2xl font-medium tracking-tight transition-colors duration-500 ${i === at ? "text-mint" : "text-pure-white"}`}>{s.verb}</span>
                  <span className="mt-1 block text-stone-muted">{s.body} {s.you || s.us}</span>
                </button>
              </li>
            ))}
          </ol>
          <figure>
            <svg viewBox="0 0 440 412" role="img" aria-label="Funnel drawing with five steps: click, register, learn, enrol, earn. It shows the order only, not conversion rates." className="w-full">
              <defs>{[["fb", "#0f3b94", "#4d8bff", "#1746a8"], ["fm", "#1a9b75", "#7df2d0", "#1fae84"]].map(([id, a, b, c]) => <linearGradient key={id} id={id}><stop offset="0" stopColor={a} /><stop offset=".38" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>)}</defs>
              {JOURNEY.map((_, n) => JOURNEY.length - 1 - n).map((i) => {
                const a = 205 - i * 33, b = a - 24, y = 30 + i * 76, ry = a / 9, rb = b / 9, on = i <= at;
                return (
                  <g key={i} style={{ transition: "opacity .5s, transform .5s", opacity: on ? 1 : 0.3, transform: i === at ? "translateY(-4px)" : "none" }}>
                    <path d={`M${220 - a} ${y}L${220 - b} ${y + 50}A${b} ${rb} 0 0 0 ${220 + b} ${y + 50}L${220 + a} ${y}Z`} fill={`url(#${i === 4 ? "fm" : "fb"})`} />
                    <ellipse cx="220" cy={y} rx={a} ry={ry} fill={i === 4 ? "#b9fbe6" : "#8db7ff"} /><ellipse cx="220" cy={y + 2} rx={a - 7} ry={ry - 4} fill={i === 4 ? "#3fcfa4" : "#2f6fe8"} />
                    <text x="220" y={y + 46} textAnchor="middle" fontSize="17" fontWeight="600" fill={i === 4 ? "#071330" : "#ffffff"}>{["Click", "Register", "Learn", "Enrol", "Earn"][i]}</text>
                  </g>
                );
              })}
            </svg>
            <figcaption className="mt-4 text-center text-sm text-stone-muted">Shows the order of steps, not conversion rates.</figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}
