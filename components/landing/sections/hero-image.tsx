"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import {
  EMPTY_HERO_MEDIA,
  findImageHero,
  heroImageKind,
  IMAGE_HEROES,
  resolveHeroImage,
  resolveHeroPosition,
  type HeroImage,
} from "@/lib/page-builder/image-heroes";
import type { StatItem } from "@/lib/page-builder/types";
import { statText } from "../pro/sections/_shared";
import type { SectionProps } from "./types";
import { CtaButton, HeroForm } from "./ui";

type HeroProps = SectionProps<"hero">;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const FOCUS = { left: 0, center: 0.5, right: 1 } as const;
/** Layouts where left/right moves the whole image column rather than the image inside it. */
const SIDE_LAYOUTS = new Set(["circle", "framed", "bold", "full"]);

/** Longer copy gets a smaller step so any headline fits its column. */
function textFit(length: number): number {
  return length <= 40 ? 1 : length <= 70 ? 0.84 : length <= 110 ? 0.7 : 0.56;
}

/** One line for a short name, a line per word for a long three-word one, otherwise two balanced lines. */
function nameLines(name: string): string[] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2 || name.length <= 9) return [words.join(" ")];
  if (words.length === 3 && name.length > 18) return words;
  let best = [words.join(" ")];
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    if (Math.max(...lines.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = lines;
  }
  return best;
}

function Stats({ items }: { items: StatItem[] }) {
  if (!items.length) return null;
  return (
    <ul className="ih-stats">
      {items.map((s) => (
        <li key={s.label}>
          <strong>{statText(s)}</strong>
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** The hero band alone. The public page and the admin preview both draw this. */
export function ImageHeroBand({ content, ctx }: HeroProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const spec = findImageHero(ctx.imageHero?.variantId) ?? IMAGE_HEROES[0];
  const media = ctx.imageHero?.media ?? EMPTY_HERO_MEDIA;
  const chosen = resolveHeroImage(spec, media);
  const image: HeroImage | null = chosen && chosen.url !== failedUrl ? chosen : null;

  // An image can fail before React attaches onError, so the element is checked on mount too.
  const checkLoaded = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth === 0) setFailedUrl(el.getAttribute("src"));
  }, []);

  const kind = image ? heroImageKind(image) : null;
  const position = resolveHeroPosition(spec, media, image);
  const cutout = kind === "cutout";
  const inColumn = !SIDE_LAYOUTS.has(spec.layout);
  // Cutouts: place in the free width. Photos: the point of the picture to keep in view (dragging right moves it right).
  const x = cutout
    ? clamp((inColumn ? FOCUS[position] : 0.5) + media.offsetX / 100, 0, 1)
    : clamp((image?.focusX ?? 0.5) - media.offsetX / 100, 0, 1);

  const vars = {
    "--ih-fit": textFit(content.headline.length),
    ...(image
      ? {
          "--ih-w": image.width,
          "--ih-h": image.height,
          "--ih-s": cutout ? clamp(media.scale, 50, 110) / 100 : clamp(media.scale, 100, 160) / 100,
          "--ih-x": x,
          // A cutout stays on the hero edge: it can sink below it but never float above it.
          "--ih-y": cutout ? clamp(media.offsetY, 0, 50) / 100 : clamp(0.2 - media.offsetY / 100, 0, 1),
          ...(!cutout && inColumn ? { "--ih-anchor": 0.3 + FOCUS[position] * 0.4 } : {}),
        }
      : {}),
  } as CSSProperties;

  const badge = content.badge || ctx.trustLine;
  const showStats = media.showStats && spec.stats;
  const lines = spec.layout === "giant" ? nameLines(ctx.mentorName) : [];

  const lead = (
    <>
      {badge ? <p className="ih-badge">{badge}</p> : null}
      <h1 className="rt-h ih-title">{content.headline}</h1>
    </>
  );
  const action = (
    <>
      <p className="ih-sub">{content.subheadline}</p>
      <CtaButton className="ih-cta">
        {ctx.primaryCta || content.mobileCta} <ArrowDown className="size-4" aria-hidden />
      </CtaButton>
    </>
  );
  const twoSided = spec.layout === "center" || spec.layout === "giant";

  return (
    <section
      className="ih"
      data-layout={spec.layout}
      data-kind={kind ?? "none"}
      data-pos={position}
      style={vars}
    >
      <div className="ih-grid">
        <div className="ih-copy ih-a">
          {lead}
          {twoSided ? null : action}
          {!twoSided && showStats ? <Stats items={ctx.imageHero?.stats ?? []} /> : null}
        </div>
        {twoSided ? <div className="ih-copy ih-b">{action}</div> : null}
        {image && lines.length ? (
          <p className="rt-h ih-name" style={{ "--ih-len": Math.max(...lines.map((l) => l.length), 4), "--ih-lines": lines.length } as CSSProperties}>
            {lines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
        ) : null}
        {image ? (
          <div className="ih-stage">
            <img
              key={image.url}
              ref={checkLoaded}
              src={image.url}
              alt={ctx.mentorName}
              width={image.width}
              height={image.height}
              fetchPriority="high"
              decoding="async"
              draggable={false}
              onError={() => setFailedUrl(image.url)}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Image hero plus the lead form as its own section directly below, in normal flow. */
export function ImageHero(props: HeroProps) {
  return (
    <>
      <ImageHeroBand {...props} />
      <section className="border-t border-hairline bg-bg-alt py-12 lg:py-16">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <HeroForm ctx={props.ctx} />
        </div>
      </section>
    </>
  );
}
