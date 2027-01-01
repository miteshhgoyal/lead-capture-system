"use client";

import { CalendarDays, Check, type LucideIcon, Megaphone, Send, Target, X } from "lucide-react";
import { useRef, useState } from "react";
import { FIT, NOT_FIT, TELEGRAM_POINTS, TELEGRAM_SAMPLES, WEEK } from "./content";
import { IconTile } from "./IconTile";
import { LinkKit } from "./LinkKit";
import { Candles } from "./Phone";

const TABS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "telegram", label: "Telegram on autopilot", icon: Send },
  { id: "share", label: "Words to paste", icon: Megaphone },
  { id: "week", label: "Your first week", icon: CalendarDays },
  { id: "fit", label: "Is it for you?", icon: Target },
];

function Telegram() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_.9fr] lg:items-center">
      <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">{TELEGRAM_POINTS.map((p) => <div key={p.title}><dt className="text-lg font-semibold">{p.title}</dt><dd className="mt-1 leading-relaxed text-warm-gray">{p.body}</dd></div>)}</dl>
      <figure className="scene">
        <ul className="space-y-3 rounded-[28px] bg-[radial-gradient(24rem_18rem_at_90%_0%,#7fb0ff,transparent_65%),linear-gradient(160deg,#2f74ff,#1746a8)] p-5 shadow-[inset_0_1.5px_0_rgba(255,255,255,.45),0_50px_70px_-36px_rgba(23,70,168,.8)] lg:[transform:rotateY(-12deg)_rotateX(4deg)]">
          {TELEGRAM_SAMPLES.map((m, i) => <li key={m.time} className="toolkit-pop max-w-[92%] rounded-2xl rounded-bl-md bg-pure-white p-4 shadow-[0_18px_30px_-14px_rgba(7,19,48,.55)]" style={{ animationDelay: `${i * 0.16}s` }}>{m.chart && <div className="mb-3 rounded-xl bg-blue-wash p-3"><Candles up="#1d5fe0" down="#8593ab" className="h-16 w-full" /></div>}<p className="leading-snug">{m.text}</p><p className="mt-1 text-right text-xs text-warm-gray">{m.time}</p></li>)}
        </ul>
        <figcaption className="mt-4 text-center text-sm text-warm-gray">Sample messages in your channel</figcaption>
      </figure>
    </div>
  );
}

function Week() {
  const [day, setDay] = useState(0);
  return (
    <div>
      <div role="group" aria-label="Pick a day" className="grid grid-cols-7 gap-1.5 sm:gap-3">
        {WEEK.map((d, i) => <button key={d.title} type="button" aria-pressed={i === day} onClick={() => setDay(i)} className={`flex min-h-16 flex-col items-center justify-center rounded-2xl text-sm font-medium transition-transform duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-signal sm:min-h-24 ${i === day ? "btn-blue -translate-y-2" : "lift text-warm-gray"}`}><span className="text-xs max-sm:sr-only">Day</span><span className="font-display text-xl sm:text-3xl">{i + 1}</span></button>)}
      </div>
      <div key={day} aria-live="polite" className="toolkit-pop mt-8 rounded-3xl bg-blue-wash p-7 sm:p-10"><p className="text-sm font-semibold text-blue-edge">Day {day + 1}</p><h3 className="mt-1 font-display text-3xl font-medium tracking-tight sm:text-5xl">{WEEK[day].title}</h3><p className="mt-3 text-lg text-warm-gray">{WEEK[day].body}</p></div>
    </div>
  );
}

function Fit() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="lift rounded-3xl p-7"><h3 className="text-xl font-semibold">A good fit</h3><ul className="mt-5 space-y-3.5">{FIT.map((t) => <li key={t} className="flex gap-3 text-lg leading-snug"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blue-signal" />{t}</li>)}</ul></div>
      <div className="rounded-3xl bg-stone-canvas p-7 shadow-[inset_0_3px_10px_rgba(23,70,168,.1)]"><h3 className="text-xl font-semibold">Not for you if</h3><ul className="mt-5 space-y-3.5">{NOT_FIT.map((t) => <li key={t} className="flex gap-3 text-lg leading-snug text-warm-gray"><X aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{t}</li>)}</ul></div>
    </div>
  );
}

/** Four former sections in one place: pick a tab instead of scrolling. */
export function Toolkit() {
  const [tab, setTab] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => { const n = (i + TABS.length) % TABS.length; setTab(n); refs.current[n]?.focus(); };
  return (
    <div>
      <div role="tablist" aria-label="What you get" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} id={`tk-${t.id}`} role="tab" type="button" aria-selected={tab === i} aria-controls="tk-panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); } }}
            className={`lift lift-hover flex items-center gap-3 rounded-2xl p-3 text-left font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-signal max-sm:flex-col max-sm:items-start sm:p-4 ${tab === i ? "!border-blue-signal ring-4 ring-blue-signal/15" : "text-warm-gray"}`}><IconTile icon={t.icon} mint={tab === i} size="sm" />{t.label}</button>
        ))}
      </div>
      <div key={tab} id="tk-panel" role="tabpanel" aria-labelledby={`tk-${TABS[tab].id}`} className="lift toolkit-pop mt-5 rounded-[32px] p-5 sm:p-10">
        {tab === 0 && <Telegram />}{tab === 1 && <LinkKit />}{tab === 2 && <Week />}{tab === 3 && <Fit />}
      </div>
    </div>
  );
}
