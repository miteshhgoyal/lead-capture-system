import { pick, type Rng } from "./prng";
import { findStyleSpec, PRO_STYLES, type StyleSpec } from "./styles";
import type {
  AccentSpend,
  Archetype,
  ArtDirectionSpec,
  Brief,
  ContrastPlan,
  DensityScale,
  DisplayScale,
  SectionKey,
  SurfaceMode,
  Tone,
} from "./types";

const DARK_TARGET_BY_ARCHETYPE: Record<Archetype, number> = {
  "dev-tool": 0.55,
  "editorial-luxury": 0.52,
  portfolio: 0.35,
  "consumer-app": 0.25,
  "local-service": 0.15,
  webinar: 0.12,
};

const CONTRAST_PLANS: readonly ContrastPlan[] = [
  "proof-strip",
  "mid-invert",
  "closing-invert",
  "double",
];

function preferredToneForArchetype(archetype: Archetype, explicitTone?: Tone): Tone {
  if (explicitTone) return explicitTone;
  switch (archetype) {
    case "dev-tool":
      return "technical";
    case "editorial-luxury":
      return "editorial";
    case "local-service":
      return "warm";
    case "consumer-app":
      return "playful";
    case "portfolio":
      return "editorial";
    default:
      return "editorial";
  }
}

function chooseFamily(
  rng: Rng,
  archetype: Archetype,
  tone: Tone,
  options: { explicitStyleId?: string; excludeStyleId?: string; mode?: SurfaceMode }
): StyleSpec {
  const explicit = findStyleSpec(options.explicitStyleId);
  if (explicit) return explicit;

  // Dark-only styles have no light look, so a "light" page never draws them. Every other style has a dark one.
  const wantDark = rng() < DARK_TARGET_BY_ARCHETYPE[archetype] && options.mode !== "light";
  const byArch = PRO_STYLES.filter((s) => s.archetypes.includes(archetype));
  const modeMatched = byArch.filter((s) =>
    wantDark ? s.allowedModes.includes("dark") && s.defaultMode === "dark" : s.defaultMode === "light"
  );
  const toneMatched = modeMatched.filter((s) => s.tones.includes(tone));

  const tier =
    toneMatched.length > 0
      ? toneMatched
      : modeMatched.length > 0
        ? modeMatched
        : byArch.length > 0
          ? byArch
          : PRO_STYLES;

  const fresh = options.excludeStyleId && tier.length > 1 ? tier.filter((s) => s.id !== options.excludeStyleId) : tier;
  return pick(rng, fresh.length > 0 ? fresh : tier);
}

function chooseDisplayScale(rng: Rng, family: StyleSpec, archetype: Archetype): DisplayScale {
  const expressive = archetype === "dev-tool" || archetype === "portfolio" || archetype === "editorial-luxury";
  if (expressive) {
    const bigPool = family.allowedDisplayScales.filter((s) => s === "large" || s === "oversized");
    if (bigPool.length > 0 && rng() < 0.88) {
      return pick(rng, bigPool);
    }
  }
  return pick(rng, family.allowedDisplayScales);
}

function chooseContrastPlan(rng: Rng, archetype: Archetype): ContrastPlan {
  if (archetype === "editorial-luxury" || archetype === "portfolio") {
    return pick(rng, ["mid-invert", "closing-invert", "double"]);
  }
  return pick(rng, CONTRAST_PLANS);
}

export function invertedSectionsForPlan(
  plan: ContrastPlan,
  sectionOrder: readonly SectionKey[]
): SectionKey[] {
  const has = (k: SectionKey) => sectionOrder.includes(k);
  const chosen: SectionKey[] = [];

  if (plan === "none-after-hero") return chosen;

  if (plan === "proof-strip") {
    if (has("stats")) chosen.push("stats");
    else if (has("testimonials")) chosen.push("testimonials");
  } else if (plan === "mid-invert") {
    if (has("offer")) chosen.push("offer");
    else if (has("mentor")) chosen.push("mentor");
    else if (has("steps")) chosen.push("steps");
  } else if (plan === "closing-invert") {
    if (has("cta")) chosen.push("cta");
  } else if (plan === "double") {
    if (has("stats")) chosen.push("stats");
    else if (has("testimonials")) chosen.push("testimonials");
    if (has("cta")) chosen.push("cta");
  }

  // Fallback guarantee: every non-"none-after-hero" plan puts at least one inverted band
  if (chosen.length === 0) {
    const fallbackOrder: readonly SectionKey[] = ["cta", "stats", "offer", "steps", "features"];
    for (const k of fallbackOrder) {
      if (has(k)) {
        chosen.push(k);
        break;
      }
    }
  }

  // Enforce: no two inverted sections directly adjacent in sectionOrder
  const filtered: SectionKey[] = [];
  for (let i = 0; i < sectionOrder.length; i++) {
    const k = sectionOrder[i];
    if (!chosen.includes(k)) continue;
    const prev = sectionOrder[i - 1];
    if (prev && filtered.includes(prev)) continue;
    filtered.push(k);
  }
  return filtered;
}

/**
 * Stage 1 Art Direction: resolves cohesive visual grammar BEFORE layout/slot selection.
 * Picks independent tokens within the chosen family instead of hard-locking all dimensions to styleId.
 */
export function pickArtDirection(
  rng: Rng,
  options: {
    archetype?: Archetype;
    brief?: Partial<Brief>;
    explicitStyleId?: string;
    excludeStyleId?: string;
    mode?: SurfaceMode;
    defaultOrder?: readonly SectionKey[];
  } = {}
): { artDirection: ArtDirectionSpec; style: StyleSpec; tone: Tone } {
  const archetype: Archetype = options.archetype ?? options.brief?.archetype ?? "webinar";
  const tone = preferredToneForArchetype(archetype, options.brief?.tone);

  const style = chooseFamily(rng, archetype, tone, {
    explicitStyleId: options.explicitStyleId,
    excludeStyleId: options.excludeStyleId,
    mode: options.mode,
  });

  const drawn: SurfaceMode = options.explicitStyleId
    ? style.defaultMode
    : style.allowedModes.length > 1
      ? rng() < DARK_TARGET_BY_ARCHETYPE[archetype]
        ? "dark"
        : "light"
      : style.defaultMode;
  const mode: SurfaceMode = options.mode ?? drawn;

  const paletteId = pick(rng, style.paletteIds);
  const fontPairing = options.explicitStyleId ? style.fontPairing : pick(rng, style.allowedFontPairings);
  const backdrop = pick(rng, style.allowedBackdrops);
  const surface = pick(rng, style.allowedSurfaces);
  const buttonStyle = pick(rng, style.allowedButtons);
  const radius = pick(rng, style.allowedRadii);
  const typeStyle = pick(rng, style.allowedTypeStyles);
  const motionPreset = pick(rng, style.allowedMotionPresets);
  const displayScale = chooseDisplayScale(rng, style, archetype);
  const density: DensityScale = pick(rng, style.allowedDensities);
  const accentSpend: AccentSpend = rng() < 0.8 ? "rare" : "measured";
  const contrastPlan = chooseContrastPlan(rng, archetype);

  const sectionOrder = options.defaultOrder ?? [
    "navbar",
    "hero",
    "stats",
    "features",
    "steps",
    "mentor",
    "offer",
    "faq",
    "cta",
    "footer",
  ];
  const invertedSections = invertedSectionsForPlan(contrastPlan, sectionOrder);

  const quietSlots: SectionKey[] = ["faq", "footer"];
  if (!invertedSections.includes("stats")) quietSlots.push("stats");

  const artDirection: ArtDirectionSpec = {
    family: style.id,
    mode,
    paletteId,
    fontPairing,
    displayScale,
    density,
    radius,
    buttonStyle,
    surface,
    typeStyle,
    backdrop,
    motionPreset,
    accentSpend,
    contrastPlan,
    moment: "hero",
    quietSlots,
    invertedSections,
    sectionRhythm: {},
  };

  return { artDirection, style, tone };
}
