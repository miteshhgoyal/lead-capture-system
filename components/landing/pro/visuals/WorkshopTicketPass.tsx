import { Calendar, Check, Clock, Video } from "lucide-react";

/**
 * Tactile perforated pass card for live free sessions (pure CSS/SVG, zero fabricated counts).
 */
export function WorkshopTicketPass({
  brandName,
  mentorName,
  highlights = ["Live Zoom Walkthrough", "Risk Sizing Framework", "Open Q&A Session"],
  ctaLabel = "Free VIP Pass",
  className = "",
}: {
  brandName: string;
  mentorName: string;
  highlights?: readonly string[];
  ctaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[var(--radius-2xl,1rem)] border border-hairline-strong bg-card shadow-md ${className}`.trim()}>
      <div className="border-b border-dashed border-hairline-strong bg-gradient-to-r from-accent/12 via-card to-accent-2/12 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <span className="pro-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--accent-text, var(--accent))" }}>
            ADMIT ONE · LIVE CLASS
          </span>
          <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent-text, var(--accent))" }}>
            {ctaLabel}
          </span>
        </div>
        <div className="mt-2 text-base font-bold text-ink">{brandName}</div>
        <div className="text-xs text-mute">Hosted live by {mentorName}</div>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex flex-wrap gap-3 text-xs text-mute">
          <span className="inline-flex items-center gap-1.5">
            <Video className="size-3.5 text-accent" aria-hidden="true" /> Live on Zoom
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5 text-accent" aria-hidden="true" /> Interactive Q&amp;A
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5 text-accent" aria-hidden="true" /> Free Entry
          </span>
        </div>

        <ul className="space-y-2 border-t border-hairline pt-3">
          {highlights.slice(0, 3).map((item) => (
            <li key={item} className="flex items-center gap-2 text-xs text-ink">
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent">
                <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
