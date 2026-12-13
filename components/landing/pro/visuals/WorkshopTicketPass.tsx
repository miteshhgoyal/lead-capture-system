import { Check, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";

/**
 * Tactile perforated or ruled specification card (pure CSS/SVG, zero fabricated counts).
 */
export function WorkshopTicketPass({
  brandName,
  mentorName,
  highlights = NEUTRAL_WIDGET_DEFAULTS.deliverables.items.map((i) => i.title),
  ctaLabel = NEUTRAL_WIDGET_DEFAULTS.ticketCta,
  headerLabel = NEUTRAL_WIDGET_DEFAULTS.ticketHeader,
  subtitlePrefix = NEUTRAL_WIDGET_DEFAULTS.ticketSubtitlePrefix,
  specs = NEUTRAL_WIDGET_DEFAULTS.ticketSpecs,
  notch = "perforated",
  specDensity = "3-col",
  className = "",
}: {
  brandName: string;
  mentorName: string;
  highlights?: readonly string[];
  ctaLabel?: string;
  headerLabel?: string;
  subtitlePrefix?: string;
  specs?: readonly { label: string; kind: "a" | "b" | "c" }[];
  notch?: "perforated" | "ruled";
  specDensity?: "3-col" | "minimal";
  className?: string;
}) {
  const specIcons = { a: Layers, b: ShieldCheck, c: Sparkles };

  return (
    <div
      className={`pro-sheen relative overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card shadow-[var(--shadow)] ${className}`.trim()}
    >
      <div
        className={`relative border-b px-5 py-4 sm:px-6 ${
          notch === "perforated" ? "border-dashed border-hairline-strong bg-bg-alt/65" : "border-hairline bg-bg-alt/40"
        }`}
      >
        {notch === "perforated" ? (
          <>
            <span aria-hidden="true" className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full border border-hairline-strong bg-bg" />
            <span aria-hidden="true" className="absolute -bottom-2.5 -right-2.5 size-5 rounded-full border border-hairline-strong bg-bg" />
          </>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <span
            className="pro-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {headerLabel}
          </span>
          <span
            className="pro-mono rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-text, var(--accent))" }}
          >
            {ctaLabel}
          </span>
        </div>
        <div className="rt-h mt-2 text-lg font-semibold tracking-tight text-ink">{brandName}</div>
        <div className="mt-0.5 text-xs text-mute">
          {subtitlePrefix} {mentorName}
        </div>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {specDensity === "3-col" ? (
          <div className="grid grid-cols-3 divide-x divide-hairline border border-hairline bg-bg/60 text-center">
            {specs.slice(0, 3).map((spec) => {
              const SpecIcon = specIcons[spec.kind] ?? Sparkles;
              return (
                <div key={spec.label} className="px-2 py-2.5">
                  <SpecIcon className="mx-auto size-3.5 text-accent" aria-hidden="true" />
                  <div className="pro-mono mt-1 text-[10px] font-semibold uppercase tracking-wider text-ink">
                    {spec.label}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        <ul className="space-y-2.5">
          {highlights.slice(0, 3).map((item, idx) => (
            <li key={item} className="flex items-center gap-2.5 text-xs text-ink sm:text-sm">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent">
                <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="flex-1">{item}</span>
              <span className="pro-mono text-[10px] text-mute">0{idx + 1}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
