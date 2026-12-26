import { ArrowUpRight } from "lucide-react";
import type { ClubExtras } from "@/lib/page-builder/club";

/** [open, close, high, low] in chart units (0 = top). Fixed sample data, not a price feed. */
const CANDLES: readonly [number, number, number, number][] = [
  [104, 92, 86, 110], [92, 98, 88, 104], [98, 80, 74, 102], [80, 86, 72, 92], [86, 66, 60, 90], [66, 72, 58, 80],
  [72, 56, 50, 76], [56, 62, 48, 70], [62, 44, 38, 66], [44, 50, 36, 58], [50, 30, 24, 54], [30, 26, 18, 38],
];

/** The hero graphic: a sample market desk. Labelled as a demo so nobody reads it as a live quote or a call. */
export function MarketDesk({ brandName, desk }: { brandName: string; desk: ClubExtras["desk"] }) {
  return (
    <figure className="club-desk rounded-3xl p-5 sm:p-6" aria-label="Illustrative market desk, not live prices">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <p className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">
            {brandName} · {desk.kicker}
          </p>
          <p className="mt-1 text-sm text-white/80">{desk.title}</p>
        </div>
        <span className="shrink-0 rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-emerald-300">
          Demo feed
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">{desk.instrument}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight">
            XAU/USD <span className="font-mono text-sm font-normal text-white/55">2,348.60</span>
          </p>
        </div>
        <p className="text-right">
          <span className="block text-sm font-bold text-emerald-300">+0.84%</span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-white/45">Illustrative</span>
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 p-3">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-white/45">
          <span>Price action</span>
          <span>15m · 1h · 4h</span>
        </div>
        <svg viewBox="0 0 320 130" className="mt-2 w-full" aria-hidden="true">
          <line x1="0" x2="272" y1="20" y2="20" stroke="#6ee7b7" strokeDasharray="4 5" strokeOpacity="0.6" />
          <line x1="0" x2="272" y1="112" y2="112" stroke="#fda4af" strokeDasharray="4 5" strokeOpacity="0.6" />
          <text x="276" y="23" fontSize="9" fill="#6ee7b7">TP 2,385</text>
          <text x="276" y="115" fontSize="9" fill="#fda4af">SL 2,318</text>
          {CANDLES.map(([open, close, high, low], i) => {
            const x = 8 + i * 22;
            const up = close < open;
            return (
              <g key={i} style={{ color: up ? "var(--desk-accent)" : "rgba(255,255,255,0.32)" }} fill="currentColor" stroke="currentColor">
                <line x1={x + 5} x2={x + 5} y1={high} y2={low} strokeWidth="1.5" />
                <rect x={x} y={Math.min(open, close)} width="10" height={Math.max(3, Math.abs(open - close))} rx="2" />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 p-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/45">Demo signal</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-bold">
            <ArrowUpRight className="size-4 shrink-0 text-emerald-300" aria-hidden /> {desk.signal}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 p-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/45">Trading desk</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-bold">
            <span className="size-2 shrink-0 animate-pulse rounded-full bg-emerald-300" /> {desk.session}
          </p>
        </div>
      </div>
    </figure>
  );
}
