import { checkPageCompatibility, compatibleVariantsForSection } from "./compatibility";
import { isProLibraryEnabled } from "./flags";
import { PRO_MOTION_PRESETS } from "./motion-presets";
import { CONTENT_POOLS } from "./pools";
import { buildProContent } from "./pro-pools";
import { entriesForSection } from "./pro-registry";
import { mulberry32, pick, randomSeed, shuffle, type Rng } from "./prng";
import { findStyleSpec, PRO_STYLES } from "./styles";
import { BUTTON_STYLES, LEGACY_THEME, PALETTES, RADII, RANDOM_ANIMATION_STYLES, RANDOM_BACKDROPS, RANDOM_SURFACES, TYPE_STYLES } from "./theme";
import {
  MIDDLE_SECTION_KEYS,
  SECTION_KEYS,
  VARIANT_COUNTS,
  variantId,
  variantIds,
  type ContentConfig,
  type LayoutConfig,
  type MiddleSectionKey,
  type NicheTag,
  type PartnerPageConfig,
  type PartnerTestimonial,
  type StatItem,
  type SectionKey,
  type ThemeConfig,
} from "./types";

/** The slice of a partner the generator looks at. */
export interface GenerateSubject {
  testimonials?: PartnerTestimonial[] | null;
  theme?: { primaryColor?: string | null } | null;
}

export interface GenerateOptions {
  /** Fixed seed (tests, reproducing a page). Omit to draw a fresh random one. */
  seed?: number;
  /** Variant 1 + pool entry 1 everywhere, original section order, no animation: the pre-randomizer page. */
  legacy?: boolean;
  /** Force the two-stage Pro generator regardless of ENABLE_PRO_LIBRARY env var. */
  pro?: boolean;
  /** Lock Stage 1 to a curated Pro style ID. */
  styleId?: string;
  /** Mentor niche tag for Stage 1 style affinity & neutral copy selection. */
  niche?: NicheTag;
  /** Exclude a previously active style ID when shuffling so consecutive shuffles look distinct. */
  excludeStyleId?: string;
  /** Exclude previous variant per section when multiple compatible options exist. */
  excludeLayoutConfig?: Partial<LayoutConfig>;
}

/** Order of sections on the original landing page (it had no testimonials or offer section). */
export const LEGACY_SECTION_ORDER: SectionKey[] = ["navbar", "hero", "features", "steps", "mentor", "stats", "faq", "cta", "footer"];

const OPENERS: readonly MiddleSectionKey[] = ["features", "steps", "stats", "offer"];

function validMiddleOrder(order: readonly MiddleSectionKey[]): boolean {
  return OPENERS.includes(order[0]) && order.indexOf("faq") >= 3 && order[0] !== "mentor";
}

/**
 * navbar first, hero second, cta then footer last; the middle sections are shuffled under a few
 * rules (open with value, not proof; FAQ near the end). Partners with no testimonials of their own
 * get that slot pushed to the end since the renderer skips it anyway.
 */
export function pickSectionOrder(rng: Rng, hasTestimonials: boolean): SectionKey[] {
  const pool = MIDDLE_SECTION_KEYS.filter((k) => hasTestimonials || k !== "testimonials");
  let middle: MiddleSectionKey[] = shuffle(rng, pool);
  for (let attempt = 0; attempt < 64 && !validMiddleOrder(middle); attempt++) middle = shuffle(rng, pool);
  if (!validMiddleOrder(middle)) middle = [...pool]; // MIDDLE_SECTION_KEYS is itself a valid order
  if (!hasTestimonials) middle.push("testimonials");
  return ["navbar", "hero", ...middle, "cta", "footer"];
}

function pickTheme(rng: Rng): ThemeConfig {
  return {
    paletteId: pick(rng, PALETTES).id,
    radius: pick(rng, RADII),
    buttonStyle: pick(rng, BUTTON_STYLES),
    typeStyle: pick(rng, TYPE_STYLES),
    animationStyle: pick(rng, RANDOM_ANIMATION_STYLES),
  };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Builds a ContentConfig by choosing a pool index per section (used by the generator and the dev preview). */
export function buildContent(choose: <K extends SectionKey | "meta">(key: K) => number): ContentConfig {
  const out: Record<string, unknown> = {};
  for (const key of [...SECTION_KEYS, "meta"] as const) {
    const entries = CONTENT_POOLS[key] as { id: string; content: unknown }[];
    const entry = entries[choose(key)];
    out[key] = { id: entry.id, ...clone(entry.content as object) };
  }
  return out as unknown as ContentConfig;
}

const round = (n: number, step: number) => Math.round(n / step) * step;
const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

/** Per-partner stat figures, so two partners' pages never show the same numbers. Saved with the page. */
export function randomStats(rng: Rng): StatItem[] {
  const students = round(between(rng, 18000, 95000), 500);
  const rating = Math.round(between(rng, 4.6, 4.9) * 10) / 10;
  const feedback = Math.round(between(rng, 89, 98));
  const fourth: StatItem[] = [
    { text: "100%", label: "Free Live Access" },
    { end: round(between(rng, 120, 900), 10), suffix: "+", label: "Live Sessions Hosted" },
    { end: Math.round(between(rng, 12, 40)), suffix: "+", label: "Countries Reached" },
  ];
  return [
    { end: students, suffix: "+", label: pick(rng, ["Students Mentored", "Learners Taught", "Traders Trained"]) },
    { end: rating, decimals: 1, suffix: " / 5", label: pick(rng, ["Average Learner Rating", "Average Session Rating"]) },
    { end: feedback, suffix: "%", label: pick(rng, ["Positive Feedback Rate", "Learner Satisfaction"]) },
    pick(rng, fourth),
  ];
}

/**
 * Two-stage seeded Pro generator:
 *   Stage 1: Draw a coherent StyleSpec (moods + palette family + font pairing + backdrop + headline + motion).
 *   Stage 2: Draw per-section variants constrained by compatibility rules (mood match, single heroic, no conflicts).
 */
export function generateProPartnerPage(partner: GenerateSubject = {}, options: GenerateOptions = {}): PartnerPageConfig {
  const seed = options.seed ?? randomSeed();
  const rng = mulberry32(seed);

  // Stage 1: When niche is unspecified (default signup/shuffle), draw across ALL 7 curated styles;
  // when explicitly shuffling, exclude the partner's previous style so consecutive shuffles look distinctly different.
  const explicitStyle = findStyleSpec(options.styleId);
  const basePool = options.niche ? PRO_STYLES.filter((s) => s.niches.includes(options.niche!)) : PRO_STYLES;
  const effectivePool = basePool.length > 0 ? basePool : PRO_STYLES;
  const freshPool = options.excludeStyleId ? effectivePool.filter((s) => s.id !== options.excludeStyleId) : effectivePool;
  const style = explicitStyle ?? pick(rng, freshPool.length > 0 ? freshPool : effectivePool);

  const niche: NicheTag = options.niche ?? pick(rng, style.niches);

  const paletteId = pick(rng, style.paletteIds);
  const backdrop = pick(rng, style.allowedBackdrops);
  const headlineTreatment =
    style.headlineTreatments.length > 0 ? pick(rng, style.headlineTreatments) : "headline_none";
  const motionSpec = PRO_MOTION_PRESETS[style.motionPreset];

  const themeConfig: ThemeConfig = {
    paletteId,
    radius: style.radius,
    buttonStyle: style.buttonStyle,
    typeStyle: style.typeStyle,
    animationStyle: motionSpec?.baseAnimationStyle ?? "soft-fade",
    backdrop,
    surface: style.surface,
    styleId: style.id,
    fontPairing: style.fontPairing,
    headlineTreatment,
    motionPreset: style.motionPreset,
  };

  // Stage 2: Draw from BOTH compatible Pro variants (strongly preferred) AND compatible varied structural layouts,
  // excluding the prior variant per section on explicit shuffle so every section genuinely randomizes cleanly.
  const layoutConfig = Object.fromEntries(SECTION_KEYS.map((k) => [k, variantId(k, 1)])) as LayoutConfig;
  const CORE_PRO_SECTIONS = new Set<SectionKey>(["hero", "features", "steps", "offer", "testimonials", "cta"]);

  for (const section of SECTION_KEYS) {
    const prevId = options.excludeLayoutConfig?.[section];
    const proCandidates = entriesForSection(section).map((e) => e.id);
    const compatiblePro = compatibleVariantsForSection(section, style, layoutConfig, themeConfig, proCandidates);
    const compatibleLegacy = compatibleVariantsForSection(section, style, layoutConfig, themeConfig, variantIds(section));

    const freshPro = prevId && compatiblePro.length > 1 ? compatiblePro.filter((id) => id !== prevId) : compatiblePro;
    const freshLegacy = prevId && compatibleLegacy.length > 1 ? compatibleLegacy.filter((id) => id !== prevId) : compatibleLegacy;

    // Showcase Pro sample components prominently (~85% on core sections, ~65% on supporting sections)
    // while occasionally blending varied structural layouts when compatible.
    const useProPool = freshPro.length > 0 && (freshLegacy.length === 0 || rng() < (CORE_PRO_SECTIONS.has(section) ? 0.85 : 0.65));

    if (useProPool) {
      layoutConfig[section] = pick(rng, freshPro);
    } else if (freshLegacy.length > 0) {
      layoutConfig[section] = pick(rng, freshLegacy);
    } else {
      layoutConfig[section] = compatiblePro[0] ?? compatibleLegacy[0] ?? variantId(section, 1);
    }
  }

  const primaryColor = partner.theme?.primaryColor ?? undefined;
  const check = checkPageCompatibility({ layoutConfig, themeConfig, primaryColor });
  if (!check.ok && themeConfig.headlineTreatment !== "headline_none") {
    themeConfig.headlineTreatment = "headline_none";
  }

  const contentConfig = buildProContent(rng, niche);
  const sectionOrder = pickSectionOrder(rng, (partner.testimonials?.length ?? 0) > 0);

  return {
    seed,
    layoutConfig,
    contentConfig,
    themeConfig,
    sectionOrder,
  };
}

/**
 * Picks one layout variant and one content set per section, a theme and a section order.
 * Runs ONCE per partner (creation, backfill or an admin "Regenerate page"); the result is saved
 * and every page view only reads it. Same seed in, same page out.
 */
export function generatePartnerPage(partner: GenerateSubject = {}, options: GenerateOptions = {}): PartnerPageConfig {
  const seed = options.seed ?? randomSeed();

  if (options.legacy) {
    const layoutConfig = Object.fromEntries(SECTION_KEYS.map((k) => [k, variantId(k, 1)])) as LayoutConfig;
    return {
      seed,
      layoutConfig,
      contentConfig: buildContent(() => 0),
      themeConfig: { ...LEGACY_THEME },
      sectionOrder: [...LEGACY_SECTION_ORDER],
    };
  }

  if (options.pro || isProLibraryEnabled()) {
    return generateProPartnerPage(partner, { ...options, seed });
  }

  const rng = mulberry32(seed);
  const layoutConfig = Object.fromEntries(
    SECTION_KEYS.map((k) => [k, variantId(k, 1 + Math.floor(rng() * VARIANT_COUNTS[k]))])
  ) as LayoutConfig;
  const contentConfig = buildContent((key) => Math.floor(rng() * CONTENT_POOLS[key].length));
  const themeConfig = pickTheme(rng);
  const sectionOrder = pickSectionOrder(rng, (partner.testimonials?.length ?? 0) > 0);
  // Drawn last so every other choice for a given seed is unchanged.
  contentConfig.stats = { ...contentConfig.stats, items: randomStats(rng) };
  themeConfig.backdrop = pick(rng, RANDOM_BACKDROPS);
  themeConfig.surface = pick(rng, RANDOM_SURFACES);

  return { seed, layoutConfig, contentConfig, themeConfig, sectionOrder };
}
