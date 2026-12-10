import { checkPageCompatibility, compatibleVariantsForSection } from "./compatibility";
import { isProLibraryEnabled } from "./flags";
import { PRO_MOTION_PRESETS } from "./motion-presets";
import { CONTENT_POOLS } from "./pools";
import { buildProContent } from "./pro-pools";
import { backdropRegistryId, entriesForSection, findRegistryEntry } from "./pro-registry";
import { mulberry32, pick, randomSeed, shuffle, type Rng } from "./prng";
import { findStyleSpec, FONT_PAIRINGS, PRO_STYLES } from "./styles";
import { BUTTON_STYLES, LEGACY_THEME, PALETTES, RADII, RANDOM_ANIMATION_STYLES, RANDOM_BACKDROPS, RANDOM_SURFACES, TYPE_STYLES } from "./theme";
import {
  MIDDLE_SECTION_KEYS,
  PRO_BACKDROPS,
  SECTION_KEYS,
  VARIANT_COUNTS,
  variantId,
  variantIds,
  type Backdrop,
  type ContentConfig,
  type FontPairingId,
  type LayoutConfig,
  type MiddleSectionKey,
  type NicheTag,
  type PartnerPageConfig,
  type PartnerTestimonial,
  type ProMotionPresetId,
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

const WIDGET_SLOT_POOLS: Partial<Record<SectionKey, readonly string[]>> = {
  navbar: ["ambient_scroll-ruler"],
  hero: ["visual_module-deck", "visual_orbit-ring", "visual_scroll-expand", "visual_ticket-pass", "proof_sticker-board"],
  features: ["widget_syllabus-meter", "widget_skill-mix", "widget_elastic-pills", "ambient_keyword-cascade"],
  steps: ["widget_outcome-checklist", "widget_session-agenda"],
  mentor: ["visual_scroll-expand", "visual_ascii-monogram"],
  stats: ["widget_discipline-curve"],
  testimonials: ["proof_reactions", "proof_helpful"],
  offer: ["widget_course-compare", "widget_before-after", "proof_deliverables-stack"],
  faq: ["widget_flashcards", "proof_helpful"],
  cta: ["ambient_tools-marquee", "headline_seal"],
  footer: ["ambient_curved-marquee", "ambient_tools-marquee"],
};

const ALL_FONT_PAIRING_IDS = Object.keys(FONT_PAIRINGS) as FontPairingId[];
const ALL_MOTION_PRESET_IDS = Object.keys(PRO_MOTION_PRESETS) as ProMotionPresetId[];

/**
 * Two-stage seeded Pro generator:
 *   Stage 1: Draw a StyleSpec mood anchor (unless locked by `styleId`), while dynamically varying
 *            palette, backdrop, font pairing, radius, surface, buttons, and headline treatment end-to-end.
 *   Stage 2: Draw across ALL compatible Pro + legacy structural layouts per section and dynamically
 *            attach compatible samples.txt widgets via `themeConfig.proWidgets` on structural layouts.
 */
export function generateProPartnerPage(partner: GenerateSubject = {}, options: GenerateOptions = {}): PartnerPageConfig {
  const seed = options.seed ?? randomSeed();
  const rng = mulberry32(seed);

  const explicitStyle = findStyleSpec(options.styleId);
  const basePool = options.niche ? PRO_STYLES.filter((s) => s.niches.includes(options.niche!)) : PRO_STYLES;
  const effectivePool = basePool.length > 0 ? basePool : PRO_STYLES;
  const freshPool = options.excludeStyleId ? effectivePool.filter((s) => s.id !== options.excludeStyleId) : effectivePool;
  const style = explicitStyle ?? pick(rng, freshPool.length > 0 ? freshPool : effectivePool);

  const niche: NicheTag = options.niche ?? pick(rng, style.niches);

  // When styleId is NOT explicitly locked, randomize theme dimensions freely across all presets (not prefixed style defaults)
  const compatibleProBackdrops: Backdrop[] = PRO_BACKDROPS.filter((b) => {
    const reg = findRegistryEntry(backdropRegistryId(b) ?? "");
    return reg ? reg.moods.some((m) => style.moods.includes(m)) : false;
  });
  const allCompatibleBackdrops: Backdrop[] = [...compatibleProBackdrops, ...RANDOM_BACKDROPS];

  const paletteId = explicitStyle ? pick(rng, style.paletteIds) : pick(rng, PALETTES).id;
  const backdrop = explicitStyle ? pick(rng, style.allowedBackdrops) : pick(rng, allCompatibleBackdrops);
  const radius = explicitStyle ? style.radius : pick(rng, RADII);
  const buttonStyle = explicitStyle ? style.buttonStyle : pick(rng, BUTTON_STYLES);
  const typeStyle = explicitStyle ? style.typeStyle : pick(rng, TYPE_STYLES);
  const surface = explicitStyle ? style.surface : pick(rng, RANDOM_SURFACES);
  const fontPairing = explicitStyle ? style.fontPairing : pick(rng, ALL_FONT_PAIRING_IDS);
  const motionPreset = explicitStyle ? style.motionPreset : pick(rng, ALL_MOTION_PRESET_IDS);

  const allHeadlines = ["headline_none", "headline_editorial", "headline_rotating", "headline_proximity", "headline_blueprint", "headline_seal", "headline_warp"];
  const compatibleHeadlines = allHeadlines.filter((h) => {
    const reg = findRegistryEntry(h);
    return reg ? reg.moods.some((m) => style.moods.includes(m)) : true;
  });
  const headlinePool = explicitStyle
    ? style.headlineTreatments.length > 0
      ? style.headlineTreatments
      : ["headline_none"]
    : compatibleHeadlines.length > 0
      ? compatibleHeadlines
      : ["headline_none"];
  const headlineTreatment = pick(rng, headlinePool);
  const motionSpec = PRO_MOTION_PRESETS[motionPreset];

  const themeConfig: ThemeConfig = {
    paletteId,
    radius,
    buttonStyle,
    typeStyle,
    animationStyle: motionSpec?.baseAnimationStyle ?? "soft-fade",
    backdrop,
    surface,
    styleId: style.id,
    fontPairing,
    headlineTreatment,
    motionPreset,
  };

  // Stage 2: Draw across BOTH all compatible Pro layouts AND all compatible legacy structural layouts
  // so no two consecutive shuffles get stuck on the same 2-3 prefixed layouts.
  const layoutConfig = Object.fromEntries(SECTION_KEYS.map((k) => [k, variantId(k, 1)])) as LayoutConfig;
  const primaryColor = partner.theme?.primaryColor ?? undefined;

  for (const section of SECTION_KEYS) {
    const prevId = options.excludeLayoutConfig?.[section];
    const proCandidates = entriesForSection(section).map((e) => e.id);
    const compatiblePro = compatibleVariantsForSection(section, style, layoutConfig, themeConfig, proCandidates);
    const compatibleLegacy = compatibleVariantsForSection(section, style, layoutConfig, themeConfig, variantIds(section));

    const combined = [...compatiblePro, ...compatibleLegacy];
    const freshCombined = prevId && combined.length > 1 ? combined.filter((id) => id !== prevId) : combined;
    const pool = freshCombined.length > 0 ? freshCombined : combined;
    layoutConfig[section] = pool.length > 0 ? pick(rng, pool) : variantId(section, 1);
  }

  // Stage 3: Dynamically inject compatible samples.txt widgets onto non-_pro structural sections
  // so EVERY shuffle pairs full structural layout randomness with live sample components.
  const proWidgets: Partial<Record<SectionKey, string>> = {};
  const extraIds: string[] = [];

  for (const section of SECTION_KEYS) {
    if (layoutConfig[section].includes("_pro")) continue;
    const slotPool = WIDGET_SLOT_POOLS[section];
    if (!slotPool || slotPool.length === 0) continue;

    // Include samples on most sections (~80% hero/features/steps/offer, ~60% others) while respecting compatibility rules
    const attachProb = section === "hero" || section === "features" || section === "steps" || section === "offer" ? 0.85 : 0.6;
    if (rng() > attachProb) continue;

    const compatWidgets = slotPool.filter((wid) => {
      // Avoid duplicate headline seal in CTA if hero already uses headline_seal
      if (section === "cta" && wid === "headline_seal" && themeConfig.headlineTreatment === "headline_seal") return false;
      return checkPageCompatibility({
        layoutConfig,
        themeConfig,
        primaryColor,
        extraComponentIds: [...extraIds, wid],
      }).ok;
    });

    if (compatWidgets.length > 0) {
      const pickedWidget = pick(rng, compatWidgets);
      proWidgets[section] = pickedWidget;
      extraIds.push(pickedWidget);
    }
  }

  if (Object.keys(proWidgets).length > 0) {
    themeConfig.proWidgets = proWidgets;
  }

  const check = checkPageCompatibility({ layoutConfig, themeConfig, primaryColor, extraComponentIds: extraIds });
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
