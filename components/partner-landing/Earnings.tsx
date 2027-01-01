"use client";

import { useRef, useState } from "react";
import { DISCLAIMER, rupees } from "./content";
import { track } from "./track";

const FIELDS = [
  { key: "leads", label: "Paying leads", min: 1, max: 200, step: 1, show: (n: number) => n.toLocaleString("en-IN") },
  { key: "amount", label: "Amount each pays", min: 500, max: 50000, step: 500, show: rupees },
  { key: "share", label: "Your share", min: 1, max: 50, step: 1, show: (n: number) => `${n}%` },
] as const;
const START = { leads: 10, amount: 5000, share: 20 };

export function Earnings() {
  const [v, setV] = useState(START);
  const sent = useRef(false);
  const total = v.leads * v.amount;
  const yours = Math.round((total * v.share) / 100);
  const changed = v.leads !== START.leads || v.amount !== START.amount || v.share !== START.share;
  return (
    <div>
      <div className="grid lift overflow-hidden rounded-[32px] lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-8 p-6 sm:p-10">
          {FIELDS.map((f) => {
            const fill = ((v[f.key] - f.min) / (f.max - f.min)) * 100;
            return (
              <div key={f.key}>
                <div className="flex items-baseline justify-between gap-4"><label htmlFor={`calc-${f.key}`} className="font-semibold text-ink-black">{f.label}</label><output htmlFor={`calc-${f.key}`} className="font-display text-2xl font-medium tabular-nums text-ink-black">{f.show(v[f.key])}</output></div>
                <input id={`calc-${f.key}`} type="range" min={f.min} max={f.max} step={f.step} value={v[f.key]} aria-valuetext={f.show(v[f.key])}
                  onChange={(e) => {
                    setV({ ...v, [f.key]: Number(e.target.value) });
                    if (!sent.current) { sent.current = true; track("partner_calculator_use"); }
                  }}
                  className="fcl-range mt-3" style={{ "--fill": `${fill}%` } as React.CSSProperties} />
              </div>
            );
          })}
          <button type="button" disabled={!changed} onClick={() => setV(START)} className="min-h-11 text-sm font-semibold text-blue-edge underline underline-offset-4 disabled:invisible">Back to the example</button>
        </div>
        <div className="flex flex-col justify-between gap-8 bg-[radial-gradient(28rem_20rem_at_90%_0%,#6ea8ff,transparent_65%),linear-gradient(160deg,#2f74ff,#1746a8)] p-6 text-pure-white shadow-[inset_0_1.5px_0_rgba(255,255,255,.35)] sm:p-10">
          <div aria-live="polite" aria-atomic="true"><p className="text-lg">Your share</p><p className="mt-2 break-words font-display text-[clamp(2.8rem,7vw,4.6rem)] font-medium leading-none tracking-[-.04em] tabular-nums">{rupees(yours)}</p></div>
          <p className="text-lg tabular-nums leading-relaxed">{v.leads.toLocaleString("en-IN")} paying leads × {rupees(v.amount)} × {v.share}%</p>
        </div>
      </div>
      <p className="mt-4 rounded-2xl bg-blue-wash px-5 py-4 font-medium text-ink-black">{DISCLAIMER}{changed && <span className="font-normal"> The result above uses the values you set on the sliders.</span>}</p>
    </div>
  );
}
