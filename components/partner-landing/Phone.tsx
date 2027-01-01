import type { ReactNode } from "react";

/** A plain phone outline around a small drawing of a page. Decorative unless given a label. */
export function Phone({ url, children, label, className = "" }: { url: string; children: ReactNode; label: string; className?: string }) {
  return (
    <div role="img" aria-label={label} className={`relative mx-auto w-[272px] rounded-[40px] bg-ink-black p-2.5 shadow-[0_40px_80px_-30px_rgba(15,31,61,.55)] ${className}`}>
      <div className="h-[540px] overflow-hidden rounded-[31px] bg-pure-white">
        <div className="flex h-11 items-end justify-center bg-stone-canvas pb-1.5">
          <span className="max-w-[210px] truncate rounded-full bg-pure-white px-3 py-1 text-[11px] font-medium text-warm-gray">{url}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A tiny candlestick drawing. Shapes only, no market data. */
export function Candles({ up, down, className = "" }: { up: string; down: string; className?: string }) {
  const c = [[8, 46, 20, 1], [22, 38, 24, 1], [36, 42, 16, 0], [50, 30, 26, 1], [64, 34, 14, 0], [78, 22, 24, 1], [92, 26, 12, 0], [106, 12, 24, 1]];
  return (
    <svg viewBox="0 0 120 76" aria-hidden="true" className={className}>
      {c.map(([x, y, h, u]) => <g key={x} fill={u ? up : down}><rect x={x + 3.4} y={y - 6} width="1.2" height={h + 12} /><rect x={x} y={y} width="8" height={h} rx="1.5" /></g>)}
    </svg>
  );
}
