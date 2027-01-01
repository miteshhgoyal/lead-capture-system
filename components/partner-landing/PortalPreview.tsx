"use client";

import { useRef, useState } from "react";

const TABS = ["Dashboard", "My Leads", "Revenue", "Telegram", "Settings"] as const;
/** Made-up sample numbers from the brief: 25 payments of ₹5,000. */
const TOTALS = [["Revenue", "₹1,25,000"], ["Your share (20%)", "₹25,000"], ["Payments", "25"], ["Customers", "25"]];
const ROWS = [["Sample lead A", "98••••••21"], ["Sample lead B", "70••••••48"], ["Sample lead C", "81••••••06"]];
const LINE = [15, 40, 65, 100, 125];

function Rows({ paid }: { paid: boolean }) {
  return (
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead className="text-warm-gray"><tr><th className="py-2 pr-3 font-medium">Name</th><th className="py-2 pr-3 font-medium">Phone</th>{paid && <><th className="py-2 pr-3 text-right font-medium">Paid</th><th className="py-2 text-right font-medium">Share</th></>}</tr></thead>
      <tbody className="tabular-nums text-ink-black">{ROWS.map(([n, p]) => <tr key={n} className="border-t border-stone-border"><td className="py-3 pr-3">{n}</td><td className="whitespace-nowrap py-3 pr-3">{p}</td>{paid && <><td className="py-3 pr-3 text-right">₹5,000</td><td className="py-3 text-right font-semibold">₹1,000</td></>}</tr>)}</tbody>
    </table></div>
  );
}
const Totals = () => <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">{TOTALS.map(([l, v]) => <div key={l} className="lift rounded-xl p-4"><dt className="text-xs text-warm-gray">{l}</dt><dd className="mt-1 font-display text-xl font-medium tabular-nums text-ink-black sm:text-2xl">{v}</dd></div>)}</dl>;

function Trend() {
  const [hover, setHover] = useState<number | null>(null);
  const pts = LINE.map((v, i) => [30 + i * 125, 130 - v * 0.9] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  const show = hover ?? LINE.length - 1;
  return (
    <figure className="mt-5 rounded-xl border border-stone-border p-4">
      <figcaption className="text-sm font-semibold text-ink-black">Revenue, running total</figcaption>
      <svg viewBox="0 0 560 160" role="img" aria-label="Sample line rising to ₹1,25,000 over five weeks. Made-up numbers." className="mt-2 w-full" onPointerLeave={() => setHover(null)}>
        <path d="M30 130H530M30 85H530M30 40H530" stroke="#e0e8f5" /><path d={`${d}L530 130L30 130Z`} fill="#1d5fe0" opacity=".1" /><path d={d} data-draw pathLength={1} fill="none" stroke="#1d5fe0" strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map(([x, y], i) => <g key={x}><rect x={x - 60} width="120" height="160" fill="transparent" onPointerEnter={() => setHover(i)} /><circle cx={x} cy={y} r={show === i ? 6 : 4} fill="#1d5fe0" stroke="#fff" strokeWidth="2" /><text x={x} y="152" textAnchor="middle" fontSize="12" fill="#586883">Week {i + 1}</text></g>)}
        <text x={Math.min(pts[show][0], 490)} y={Math.max(14, pts[show][1] - 12)} textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f1f3d">₹{(LINE[show] * 1000).toLocaleString("en-IN")}</text>
      </svg>
    </figure>
  );
}

export function PortalPreview() {
  const [tab, setTab] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => { const n = (i + TABS.length) % TABS.length; setTab(n); refs.current[n]?.focus(); };
  return (
    <figure className="scene">
      <div data-tilt className="overflow-hidden rounded-[24px] border border-stone-border bg-pure-white shadow-[0_2px_4px_rgba(15,31,61,.06),0_30px_60px_-20px_rgba(23,70,168,.35),0_90px_120px_-60px_rgba(7,19,48,.55)] md:grid md:min-h-[480px] md:grid-cols-[200px_1fr]">
        <div role="tablist" aria-label="Sample portal menu" className="flex gap-1 overflow-x-auto bg-[linear-gradient(180deg,#14306e,#071330)] p-3 md:flex-col md:p-4">
          {TABS.map((t, i) => (
            <button key={t} ref={(el) => { refs.current[i] = el; }} id={`pt-${i}`} role="tab" type="button" aria-selected={tab === i} aria-controls="pt-panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
              onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(i + 1); } if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(i - 1); } }}
              className={`min-h-12 shrink-0 rounded-xl px-4 text-left text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-mint ${tab === i ? "bg-blue-signal text-pure-white" : "text-stone-muted hover:bg-pure-white/10 hover:text-pure-white"}`}>{t}</button>
          ))}
        </div>
        <div role="tabpanel" id="pt-panel" aria-labelledby={`pt-${tab}`} className="min-w-0 p-5 sm:p-7">
          {tab === 0 && <><Totals /><Trend /></>}
          {tab === 1 && <><h3 className="font-semibold text-ink-black">Every lead, with filters and export</h3><div className="mt-4"><Rows paid={false} /></div></>}
          {tab === 2 && <><h3 className="font-semibold text-ink-black">Who paid, for what, and when</h3><p className="mb-4 mt-1 text-sm text-warm-gray">See the trend for 7, 30 or 90 days, or all time.</p><Totals /><div className="mt-4"><Rows paid /></div></>}
          {tab === 3 && <><h3 className="font-semibold text-ink-black">Your channel and your voice</h3><ul className="mt-4 divide-y divide-stone-border text-ink-black"><li className="py-3">Connect your channel, or disconnect it</li><li className="py-3">Preview your voice on a sample message</li><li className="py-3">See what was posted for you</li></ul></>}
          {tab === 4 && <><h3 className="font-semibold text-ink-black">Your account</h3><ul className="mt-4 divide-y divide-stone-border text-ink-black"><li className="py-3">Phone number and email</li><li className="py-3">Password</li></ul></>}
        </div>
      </div>
      <figcaption className="mt-4 text-center text-sm text-warm-gray">Sample screen with made-up numbers.</figcaption>
    </figure>
  );
}
