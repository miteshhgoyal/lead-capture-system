"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, FileSpreadsheet, Video } from "lucide-react";

export interface DeliverableItem {
  id: string;
  title: string;
  detail: string;
  kind: "live" | "sheet" | "guide";
}

const DEFAULT_DELIVERABLES: DeliverableItem[] = [
  { id: "d1", kind: "live", title: "Live Masterclass Seat", detail: "Interactive Zoom session + chart Q&A" },
  { id: "d2", kind: "sheet", title: "Position Sizing Worksheet", detail: "Simple risk-per-setup reference" },
  { id: "d3", kind: "guide", title: "Pre-Market Review Checklist", detail: "Step-by-step routine template" },
];

const ICONS = {
  live: Video,
  sheet: FileSpreadsheet,
  guide: BookOpen,
};

/**
 * Adapted from ToastStack: static session deliverables arranged in a 3-card depth stack
 * that fans open cleanly on hover, focus, or tap. Zero fake notifications.
 */
export function DeliverablesStack({
  items = DEFAULT_DELIVERABLES,
  className = "",
}: {
  items?: readonly DeliverableItem[];
  className?: string;
}) {
  const list = (items.length ? items : DEFAULT_DELIVERABLES).slice(0, 3);
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`rounded-[var(--radius-2xl,1rem)] border border-hairline bg-card p-5 ${className}`.trim()}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="pro-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--accent-text, var(--accent))" }}>
          INCLUDED FREE
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="min-h-[36px] rounded-full border border-hairline px-3 text-xs font-medium text-mute transition hover:border-accent hover:text-ink"
        >
          {open ? "Collapse" : "Inspect all"}
        </button>
      </div>

      <div className="space-y-2.5">
        {list.map((item, idx) => {
          const IconCmp = ICONS[item.kind] ?? CheckCircle2;
          const overlap = !open && idx > 0;
          return (
            <div
              key={item.id}
              style={{
                transform: overlap ? `translateY(${-idx * 6}px) scale(${1 - idx * 0.03})` : "none",
                zIndex: list.length - idx,
              }}
              className="relative flex items-center gap-3 rounded-xl border border-hairline bg-bg p-3.5 shadow-sm transition-transform duration-300"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <IconCmp className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-ink">{item.title}</div>
                <div className="truncate text-xs text-mute">{item.detail}</div>
              </div>
              <CheckCircle2 className="size-4 shrink-0 text-up" aria-hidden="true" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
