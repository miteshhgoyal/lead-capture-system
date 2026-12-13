"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { NEUTRAL_WIDGET_DEFAULTS } from "@/lib/page-builder/archetype-data";
import { parseIntroVideoUrl } from "@/lib/page-builder/video";
import { usePrefersReducedMotion } from "../../motion/hooks";
import { useScrollProgress } from "../hooks/useScrollProgress";

/**
 * Adapted from ScrollExpand: scroll-linked clip-path inset expansion on desktop,
 * static crisp poster/preview card on mobile and reduced-motion.
 */
export function ScrollExpandFrame({
  title,
  subtitle,
  videoUrl,
  mentorName,
  badgeText,
  tags = NEUTRAL_WIDGET_DEFAULTS.scrollExpandTags,
  media = "gradient",
  radius: radiusStyle = "soft",
  zoom = false,
  sticky = false,
  className = "",
}: {
  title: string;
  subtitle?: string;
  videoUrl?: string;
  mentorName: string;
  badgeText?: string;
  tags?: readonly string[];
  media?: "gradient" | "image" | "video";
  radius?: "soft" | "sharp" | "pill";
  zoom?: boolean;
  sticky?: boolean;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const progress = useScrollProgress(hostRef, !reduced);
  const [playing, setPlaying] = useState(false);

  const parsed = parseIntroVideoUrl(videoUrl);
  const eased = reduced ? 1 : progress * progress * (3 - 2 * progress);
  const insetX = Math.max(0, (1 - eased) * 5);
  const baseRadius = radiusStyle === "sharp" ? 4 : radiusStyle === "pill" ? 36 : 24;
  const radius = Math.max(4, baseRadius - eased * 10);
  const bgSurface =
    media === "image"
      ? "bg-gradient-to-tr from-bg-alt via-card to-accent/10"
      : media === "video"
        ? "bg-gradient-to-b from-bg-alt to-card"
        : "bg-gradient-to-br from-accent/15 via-card to-accent-2/15";

  return (
    <div ref={hostRef} className={`${sticky ? "lg:sticky lg:top-24" : ""} ${className}`.trim()}>
      <div
        className="relative overflow-hidden border border-hairline-strong bg-card shadow-lg transition-[clip-path] duration-75"
        style={{
          clipPath: reduced ? undefined : `inset(0% ${insetX.toFixed(2)}% 0% ${insetX.toFixed(2)}% round ${radius.toFixed(0)}px)`,
          borderRadius: radiusStyle === "sharp" ? "0.25rem" : "var(--radius-2xl, 1rem)",
          transform: zoom && !reduced ? `scale(${(0.96 + eased * 0.04).toFixed(3)})` : undefined,
        }}
      >
        {parsed && playing ? (
          <div className="aspect-video w-full bg-bg-alt">
            {parsed.kind === "cloudinary" ? (
              <video src={parsed.videoUrl} controls autoPlay playsInline className="size-full object-cover" />
            ) : (
              <iframe
                src={parsed.embedUrl}
                title={`Overview by ${mentorName}`}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="size-full border-0"
              />
            )}
          </div>
        ) : (
          <div className={`relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden px-[8%] py-6 sm:px-[10%] sm:py-8 ${bgSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="pro-mono rounded-full border border-hairline bg-card/85 px-3 py-1 text-[11px] font-semibold text-ink">
                {badgeText || (parsed ? "OVERVIEW VIDEO" : NEUTRAL_WIDGET_DEFAULTS.scrollExpandBadge)}
              </span>
              <span className="text-xs font-medium text-mute">{mentorName}</span>
            </div>

            <div className="my-auto py-4">
              <h3 className="rt-h max-w-xl text-xl font-semibold text-ink sm:text-3xl">{title}</h3>
              {subtitle ? <p className="mt-2 max-w-lg text-xs text-mute sm:text-sm">{subtitle}</p> : null}
            </div>

            <div className="flex items-center justify-between gap-4">
              {parsed ? (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="rt-btn inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 text-sm"
                >
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  Watch 60-sec intro
                </button>
              ) : (
                <div className="flex flex-wrap gap-2 text-xs text-mute">
                  {tags.map((tag) => (
                    <span key={tag} className="rounded-lg border border-hairline bg-card/80 px-2.5 py-1">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
