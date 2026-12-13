"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

export interface FlowNodeItem {
  id: string;
  step: string;
  title: string;
  detail: string;
  tag: string;
}

/**
 * Dotted or clean studio stage with connected flow nodes and selectable inspection bar.
 */
export function SessionFlowCanvas({
  nodes = NEUTRAL_WIDGET_DEFAULTS.flowNodes,
  brandName = "Studio",
  sectionBadge = "Architecture Flow",
  connector = "dashed",
  surface = "dots",
  className = "",
}: {
  nodes?: readonly FlowNodeItem[];
  brandName?: string;
  sectionBadge?: string;
  connector?: "dashed" | "solid";
  surface?: "dots" | "plain";
  className?: string;
}) {
  const list = nodes.length >= 3 ? nodes.slice(0, 3) : NEUTRAL_WIDGET_DEFAULTS.flowNodes;
  const [activeIdx, setActiveIdx] = useState(0);
  const active = list[activeIdx] ?? list[0];

  return (
    <div
      className={`overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card shadow-[var(--shadow)] ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-bg-alt/70 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex size-5 items-center justify-center rounded bg-accent/15 text-accent">
            <Layers className="size-3" aria-hidden="true" />
          </span>
          <span className="font-semibold text-ink">{brandName}</span>
          <span className="text-mute">/</span>
          <span className="pro-mono text-[10px] uppercase tracking-wider text-mute">{sectionBadge}</span>
        </div>
        <span
          className="pro-mono inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-text, var(--accent))" }}
        >
          <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
          Interactive Map
        </span>
      </div>

      <div
        className="relative p-4 sm:p-6"
        style={
          surface === "dots"
            ? {
                backgroundImage: "radial-gradient(color-mix(in oklab, var(--ink) 16%, transparent) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }
            : undefined
        }
      >
        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 600 40"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-0 right-0 top-1/2 hidden h-6 w-full -translate-y-1/2 sm:block"
          >
            <path
              d="M 100 20 C 170 20, 210 20, 300 20 C 390 20, 430 20, 500 20"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.75"
              className={connector === "dashed" ? "pro-dash-flow" : undefined}
              opacity="0.7"
            />
          </svg>

          {list.map((node, i) => {
            const selected = i === activeIdx;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                aria-pressed={selected}
                className={`pro-sheen relative z-10 flex flex-col justify-between rounded-[var(--radius-xl,0.75rem)] border p-4 text-left transition-all duration-300 ${
                  selected
                    ? "border-accent bg-card shadow-md ring-1 ring-accent/25"
                    : "border-hairline-strong bg-card/95 hover:-translate-y-0.5 hover:border-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="pro-mono text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: selected ? "var(--accent-text, var(--accent))" : "var(--mute)" }}
                  >
                    {node.step} · {node.tag}
                  </span>
                  {selected ? (
                    <CheckCircle2 className="size-3.5 text-accent" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="size-3 text-mute" aria-hidden="true" />
                  )}
                </div>
                <div className="rt-h mt-2.5 text-sm font-semibold leading-snug text-ink">{node.title}</div>
                <div className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-mute">{node.detail}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl,0.75rem)] border border-hairline bg-card/95 px-4 py-3 backdrop-blur-xs">
          <div className="min-w-0 flex-1">
            <span className="pro-mono text-[10px] font-semibold uppercase tracking-widest text-mute">
              STEP {active.step} FOCUS
            </span>
            <p className="mt-0.5 text-xs font-medium text-ink sm:text-sm">{active.detail}</p>
          </div>
          <span
            className="pro-mono shrink-0 rounded-md bg-accent/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {active.tag}
          </span>
        </div>
      </div>
    </div>
  );
}
