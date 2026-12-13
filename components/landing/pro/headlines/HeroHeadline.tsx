"use client";

import type { Archetype, ComponentVariantMap } from "@/lib/page-builder/types";

/** Treatments that tint the closing words; every other treatment renders a plain headline. */
const ACCENT_TAIL = new Set(["headline_rotating", "headline_warp", "headline_proximity"]);

/**
 * One calm, semantic <h1>. The headline is always the real copy, in reading order:
 * no rotating replacements, warping or frames that change what the sentence says.
 */
export function HeroHeadline({
  treatment,
  headline,
  eyebrow,
}: {
  treatment?: string;
  headline: string;
  eyebrow?: string;
  archetype?: Archetype;
  variantConfig?: ComponentVariantMap;
  fallbackPhrases?: readonly string[];
}) {
  const words = headline.trim().split(/\s+/);
  const tail = treatment && ACCENT_TAIL.has(treatment) && words.length > 4 ? 2 : 0;

  return (
    <div>
      {eyebrow ? (
        <div className="mb-3 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--accent-text, var(--accent))" }}>
          {eyebrow}
        </div>
      ) : null}
      <h1 className="rt-h pro-hero-display font-semibold text-ink">
        {tail ? (
          <>
            {words.slice(0, -tail).join(" ")}{" "}
            <span style={{ color: "var(--accent-text, var(--accent))" }}>{words.slice(-tail).join(" ")}</span>
          </>
        ) : (
          headline
        )}
      </h1>
    </div>
  );
}
