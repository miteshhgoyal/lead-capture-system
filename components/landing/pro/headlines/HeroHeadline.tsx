"use client";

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
}: {
  treatment?: string;
  headline: string;
  eyebrow?: string;
}) {
  switch (treatment) {
    case "headline_rotating": {
      const words = headline.trim().split(/\s+/);
      const splitAt = Math.max(2, Math.ceil(words.length * 0.6));
      const prefix = words.slice(0, splitAt).join(" ");
      const tail = words.slice(splitAt).join(" ");
      const phrases = tail ? [tail, "With Clear Risk Rules", "Live On Zoom"] : ["With Structure", "With Clear Risk Rules", "Live On Zoom"];
      return <RotatingOutcomeWord prefix={prefix} phrases={phrases} />;
    }
    case "headline_proximity":
      return <ProximityWeightHeadline text={headline} />;
    case "headline_blueprint":
      return <BlueprintHeadlineFrame text={headline} annotation={eyebrow || "LIVE MASTERCLASS · ARCHITECTURE"} />;
    case "headline_seal":
      return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[50px] lg:leading-[1.08]">
            {headline}
          </h1>
          <RotatingClassSeal className="self-start sm:self-center" />
        </div>
      );
    case "headline_editorial":
      return <EditorialSerifHeadline text={headline} eyebrow={eyebrow} />;
    case "headline_warp":
      return <WarpHeadline text={headline} eyebrow={eyebrow} />;
    default:
      return (
        <h1 className="rt-h text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
          {headline}
        </h1>
      );
  }
}
