"use client";

import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import type { Archetype, ComponentVariantMap } from "@/lib/page-builder/types";
import { resolveVariant } from "@/lib/page-builder/variants";
import { BlueprintHeadlineFrame } from "./BlueprintHeadlineFrame";
import { EditorialSerifHeadline } from "./EditorialSerifHeadline";
import { ProximityWeightHeadline } from "./ProximityWeightHeadline";
import { RotatingClassSeal } from "./RotatingClassSeal";
import { RotatingOutcomeWord } from "./RotatingOutcomeWord";
import { WarpHeadline } from "./WarpHeadline";

/** Dispatches the selected hero-headline treatment cleanly while always rendering a semantic <h1>. */
export function HeroHeadline({
  treatment,
  headline,
  eyebrow,
  archetype,
  variantConfig,
  fallbackPhrases,
}: {
  treatment?: string;
  headline: string;
  eyebrow?: string;
  archetype?: Archetype;
  variantConfig?: ComponentVariantMap;
  fallbackPhrases?: readonly string[];
}) {
  const bundle = getArchetypeWidgetBundle(archetype);

  switch (treatment) {
    case "headline_rotating": {
      const words = headline.trim().split(/\s+/);
      const splitAt = Math.max(2, Math.ceil(words.length * 0.6));
      const prefix = words.slice(0, splitAt).join(" ");
      const tail = words.slice(splitAt).join(" ");
      const extra = fallbackPhrases ?? bundle.rotatingFallbacks;
      const phrases = tail ? [tail, ...extra.slice(0, 2)] : extra;
      const v = resolveVariant<{
        effect: "slide" | "flip" | "blur" | "scale" | "drop";
        highlight: "pill" | "underline" | "bracket" | "none";
        staggerFrom: "first" | "center" | "last";
      }>("headline_rotating", variantConfig);
      return (
        <RotatingOutcomeWord
          prefix={prefix}
          phrases={phrases}
          effect={v.effect}
          highlight={v.highlight}
          staggerFrom={v.staggerFrom}
        />
      );
    }
    case "headline_proximity": {
      const v = resolveVariant<{
        falloff: "linear" | "exponential" | "gaussian";
        idleWave: boolean;
        lift: boolean;
      }>("headline_proximity", variantConfig);
      return (
        <ProximityWeightHeadline
          text={headline}
          falloff={v.falloff}
          idleWave={v.idleWave}
          lift={v.lift}
        />
      );
    }
    case "headline_blueprint": {
      const v = resolveVariant<{
        intro: "none" | "type" | "metrics";
        lineStyle: "dashed" | "solid";
        align: "left" | "center";
        guides: boolean;
      }>("headline_blueprint", variantConfig);
      return (
        <BlueprintHeadlineFrame
          text={headline}
          annotation={eyebrow || bundle.headlineAnnotation}
          intro={v.intro}
          lineStyle={v.lineStyle}
          align={v.align}
          guides={v.guides}
        />
      );
    }
    case "headline_seal": {
      const v = resolveVariant<{
        ring: "thin" | "double" | "dashed";
        fill: "accent" | "ink" | "outline";
        direction: "cw" | "ccw";
        hover: "pause" | "speedUp" | "slowDown";
      }>("headline_seal", variantConfig);
      return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="rt-h pro-hero-display font-extrabold text-ink">{headline}</h1>
          <RotatingClassSeal
            text={bundle.sealRingText}
            centerLabel={bundle.sealCenterLabel}
            ring={v.ring}
            fill={v.fill}
            direction={v.direction}
            hover={v.hover}
            className="self-start sm:self-center"
          />
        </div>
      );
    }
    case "headline_editorial":
      return <EditorialSerifHeadline text={headline} eyebrow={eyebrow} />;
    case "headline_warp": {
      const v = resolveVariant<{
        lens: "bulge" | "pinch" | "swirl";
        chromatic: boolean;
        idleDrift: boolean;
      }>("headline_warp", variantConfig);
      return (
        <WarpHeadline
          text={headline}
          eyebrow={eyebrow}
          lens={v.lens}
          chromatic={v.chromatic}
          idleDrift={v.idleDrift}
        />
      );
    }
    default:
      return <h1 className="rt-h pro-hero-display font-extrabold text-ink">{headline}</h1>;
  }
}
