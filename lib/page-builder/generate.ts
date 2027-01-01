import { invertedSectionsForPlan, pickArtDirection } from "./art-direction";
import { checkPageCompatibility, compatibleVariantsForSection, validatePage } from "./compatibility";
import { isProLibraryEnabled } from "./flags";
import { PRO_MOTION_PRESETS } from "./motion-presets";
import { CONTENT_POOLS } from "./pools";
import { buildProContent } from "./pro-pools";
import { entriesForSection, findRegistryEntry, isCanvasVariant, isInteractiveVariant } from "./pro-registry";
import { mulberry32, pick, randomSeed, shuffle, type Rng } from "./prng";
import { buildSectionRhythmMap, expandOrder, SKELETON_TEMPLATES, templateOrderForPartner } from "./rhythm";
import { FONT_PAIRINGS } from "./styles";
import {
  BUTTON_STYLES,
  LEGACY_THEME,
  PALETTES,
  RADII,
  RANDOM_ANIMATION_STYLES,
  RANDOM_BACKDROPS,
  RANDOM_SURFACES,
  TYPE_STYLES,
} from "./theme";
import {
  ALL_SECTION_KEYS,
  defaultVariantId,
  EXTRA_SECTION_KEYS,
  MIDDLE_SECTION_KEYS,
  SECTION_KEYS,
  VARIANT_COUNTS,
  variantId,
  variantIds,
  type Archetype,
  type Brief,
  type ContentConfig,
  type CoreSectionKey,
  type LayoutConfig,
  type MiddleSectionKey,
  type NicheTag,
  type PartnerPageConfig,
  type PartnerTestimonial,
  type SectionKey,
  type StatItem,
  type ThemeConfig,
} from "./types";
import { buildVariantConfig } from "./variants";

/** The slice of a partner the generator looks at. */
export interface GenerateSubject {
  testimonials?: PartnerTestimonial[] | null;
  theme?: { primaryColor?: string | null } | null;
  name?: string | null;
  tagline?: string | null;
  /** The partner's light / dark choice. "auto" and missing leave it to the style. */
  colorMode?: "auto" | "light" | "dark" | null;
}

export interface GenerateOptions {
  /** Fixed seed (tests, reproducing a page). Omit to draw a fresh random one. */
  seed?: number;
  /** Variant 1 + pool entry 1 everywhere, original section order, no animation: the pre-randomizer page. */
  legacy?: boolean;
  /** Set false to run the legacy generator instead of the built-in Pro generator. */
  pro?: boolean;
  /** Lock Art Direction to a curated Pro style / family ID. */
  styleId?: string;
  /** Target domain archetype (`webinar` default preserves all existing callers). */
  archetype?: Archetype;
  /** Rich brief overrides cleanly wired into copy, tone, and CTA mode. */
  brief?: Partial<Brief>;
  /** Mentor niche tag for Stage 1 style affinity & neutral copy selection. */
  niche?: NicheTag;
  /** Exclude a previously active style ID when shuffling so consecutive shuffles look distinct. */
  excludeStyleId?: string;
  /** Exclude previous variant per section when multiple compatible options exist. */
  excludeLayoutConfig?: Partial<LayoutConfig>;
}

/** How often a shuffled section goes straight to the interactive layouts; the rest of the time all are equal. */
const INTERACTIVE_SHARE = 0.35;

/** Order of sections on the original landing page. */
export const LEGACY_SECTION_ORDER: SectionKey[] = [
  "navbar",
  "hero",
  "features",
  "steps",
  "mentor",
  "stats",
  "faq",
  "cta",
  "footer",
];

const OPENERS: readonly MiddleSectionKey[] = ["features", "steps", "stats", "offer"];

function validMiddleOrder(order: readonly MiddleSectionKey[]): boolean {
  return OPENERS.includes(order[0]) && order.indexOf("faq") >= 3 && order[0] !== "mentor";
}

/** Legacy section shuffler preserved intact for non-Pro mode and legacy unit tests. */
export function pickSectionOrder(rng: Rng, hasTestimonials: boolean): SectionKey[] {
  const pool = MIDDLE_SECTION_KEYS.filter((k) => hasTestimonials || k !== "testimonials");
  let middle: MiddleSectionKey[] = shuffle(rng, pool);
  for (let attempt = 0; attempt < 64 && !validMiddleOrder(middle); attempt++) middle = shuffle(rng, pool);
  if (!validMiddleOrder(middle)) middle = [...pool];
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

/** Builds a legacy ContentConfig by choosing a pool index per section. */
export function buildContent(choose: <K extends CoreSectionKey | "meta">(key: K) => number): ContentConfig {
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

/** Per-partner legacy stat figures. */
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

const NON_HEROIC_HEADLINES = ["headline_editorial", "headline_blueprint", "headline_seal", "headline_none"] as const;

/**
 * Generator v2 Constraint Solver:
 *   1. Pick ArtDirection (family, light/dark mode, unbundled tokens, displayScale, contrastPlan).
 *   2. Build variant axes for all Pro components, enforcing backdrop-pair invariants.
 *   3. Choose a SkeletonTemplate from the archetype's pool and set rhythm + inverted bands.
 *   4. Solve compatible section variants & headline treatment with up to 64 attempts
 *      (including Bug 5 re-draw fix when a heroic hero visual pairs with a heroic headline).
 *   5. Assemble archetype-authentic content with brief overrides.
 */
export function generateProPartnerPage(partner: GenerateSubject = {}, options: GenerateOptions = {}): PartnerPageConfig {
  const seed = options.seed ?? randomSeed();
  const rng = mulberry32(seed);

  const archetype: Archetype = options.archetype ?? options.brief?.archetype ?? "webinar";
  const hasTestimonials = (partner.testimonials?.length ?? 0) > 0;
  const primaryColor = partner.theme?.primaryColor ?? undefined;

  const { artDirection, style } = pickArtDirection(rng, {
    archetype,
    brief: options.brief,
    explicitStyleId: options.styleId,
    excludeStyleId: options.excludeStyleId,
    mode: partner.colorMode && partner.colorMode !== "auto" ? partner.colorMode : undefined,
  });

  // The draw always happens so seeds stay stable. Webinar pages are trading classes, so a style's other
  // niches must not decide the copy (a price-action mentor was getting design or coding class text).
  const styleNiche = pick(rng, style.niches);
  const niche: NicheTag = options.niche ?? (archetype === "webinar" ? "trading" : styleNiche);

  const templates = SKELETON_TEMPLATES[archetype];
  const template = pick(rng, templates);
  const sectionOrder = expandOrder(rng, templateOrderForPartner(template, hasTestimonials));

  const sectionRhythm = buildSectionRhythmMap(
    sectionOrder.map((section) => template.beats.find((b) => b.section === section) ?? { section, rhythm: "standard", role: "normal" })
  );
  const invertedSections = invertedSectionsForPlan(artDirection.contrastPlan, sectionOrder);
  artDirection.sectionRhythm = sectionRhythm;
  artDirection.invertedSections = invertedSections;

  const variantConfig = buildVariantConfig(rng, {
    archetype,
    density: artDirection.density,
  });

  // Prevent ASCII hero stage mode on grid/blueprint backdrops
  if (
    (artDirection.backdrop === "graph-paper" ||
      artDirection.backdrop === "blueprint" ||
      artDirection.backdrop === "grid") &&
    variantConfig.hero_pro7?.stageMode === "ascii-monogram"
  ) {
    variantConfig.hero_pro7.stageMode = "editorial-type";
  }

  const pairingSpec = FONT_PAIRINGS[artDirection.fontPairing];
  const rawHeadlinePool = style.headlineTreatments.filter(
    (h) => h !== "headline_proximity" || pairingSpec?.hasVariableDisplayWeight !== false
  );
  const headlinePool = rawHeadlinePool.length > 0 ? rawHeadlinePool : ["headline_none"];

  const motionSpec = PRO_MOTION_PRESETS[artDirection.motionPreset];
  const baseTheme: ThemeConfig = {
    paletteId: artDirection.paletteId,
    radius: artDirection.radius,
    buttonStyle: artDirection.buttonStyle,
    typeStyle: artDirection.typeStyle,
    animationStyle: motionSpec?.baseAnimationStyle ?? "soft-fade",
    backdrop: artDirection.backdrop,
    surface: artDirection.surface,
    styleId: style.id,
    fontPairing: artDirection.fontPairing,
    headlineTreatment: pick(rng, headlinePool),
    motionPreset: artDirection.motionPreset,
    niche,
    archetype,
    mode: artDirection.mode,
    displayScale: artDirection.displayScale,
    density: artDirection.density,
    accentSpend: artDirection.accentSpend,
    contrastPlan: artDirection.contrastPlan,
    templateId: template.id,
    invertedSections,
    sectionRhythm,
    artDirection,
    variantConfig,
    ...(options.brief ? { brief: options.brief } : {}),
  };

  let bestLayout: LayoutConfig | null = null;
  let bestTheme: ThemeConfig = { ...baseTheme };

  // Up to 64 attempts in the seeded constraint solver
  for (let attempt = 0; attempt < 64; attempt++) {
    const attemptTheme: ThemeConfig = {
      ...baseTheme,
      headlineTreatment: attempt === 0 ? baseTheme.headlineTreatment : pick(rng, headlinePool),
    };
    const layoutConfig = Object.fromEntries(ALL_SECTION_KEYS.map((k) => [k, defaultVariantId(k)])) as LayoutConfig;

    // Solve hero first with Bug 5 fix: allow all style-compatible hero mechanisms (including hero_pro2 / hero_pro4)
    // and if heroic conflict occurs with headlineTreatment, re-draw a non-heroic headline treatment!
    const heroCandidates = entriesForSection("hero")
      .map((e) => e.id)
      .filter((id) => {
        const entry = findRegistryEntry(id);
        return entry ? entry.moods.some((m) => style.moods.includes(m)) : false;
      });
    const prevHero = options.excludeLayoutConfig?.hero;
    const freshHeroPool =
      prevHero && heroCandidates.length > 1 ? heroCandidates.filter((id) => id !== prevHero) : heroCandidates;
    const livelyHeroes = freshHeroPool.filter(isInteractiveVariant);
    const heroPool = livelyHeroes.length > 0 && rng() < INTERACTIVE_SHARE ? livelyHeroes : freshHeroPool;
    const pickedHero = pick(rng, heroPool.length > 0 ? heroPool : ["hero_pro1"]);
    layoutConfig.hero = pickedHero;

    // Check if hero + headline creates viewport overload or pair clash -> redraw headline treatment cleanly
    const heroCompat = checkPageCompatibility({ layoutConfig, themeConfig: attemptTheme });
    if (!heroCompat.ok) {
      const calmHeadlines = NON_HEROIC_HEADLINES.filter((h) => {
        const entry = findRegistryEntry(h);
        if (!entry || !entry.moods.some((m) => style.moods.includes(m))) return false;
        return checkPageCompatibility({
          layoutConfig,
          themeConfig: { ...attemptTheme, headlineTreatment: h },
        }).ok;
      });
      attemptTheme.headlineTreatment =
        calmHeadlines.length > 0 ? pick(rng, calmHeadlines) : "headline_none";
    }

    // Fill remaining sections in template order, then any omitted SECTION_KEYS for complete LayoutConfig
    const solveOrder: SectionKey[] = [
      ...sectionOrder.filter((s) => s !== "hero"),
      ...ALL_SECTION_KEYS.filter((s) => !sectionOrder.includes(s)),
    ];

    for (const section of solveOrder) {
      const beat = template.beats.find((b) => b.section === section);
      const allPro = entriesForSection(section).map((e) => e.id);
      const compatOrder = sectionOrder.includes(section) ? sectionOrder : undefined;

      // Only enforce partial compatibility up to already-assigned active sections
      const assignedPrefixOrder = compatOrder?.filter(
        (k) => k === section || solveOrder.indexOf(k) < solveOrder.indexOf(section) || k === "hero"
      );

      let compatPro = compatibleVariantsForSection(
        section,
        style,
        layoutConfig,
        attemptTheme,
        allPro,
        assignedPrefixOrder
      );

      if (compatPro.length === 0) {
        compatPro = compatibleVariantsForSection(section, style, layoutConfig, attemptTheme, allPro);
      }
      // One moving canvas per page is a feature; two compete.
      if (Object.values(layoutConfig).some((id) => id && isCanvasVariant(id))) {
        const still = compatPro.filter((id) => !isCanvasVariant(id));
        if (still.length > 0) compatPro = still;
      }
      const lively = compatPro.filter(isInteractiveVariant);
      if (lively.length > 0 && rng() < INTERACTIVE_SHARE) {
        compatPro = lively;
      } else if (beat?.preferredVariants && compatPro.length > 1 && rng() < 0.7) {
        const preferred = compatPro.filter((id) => beat.preferredVariants!.includes(id));
        if (preferred.length > 0) compatPro = preferred;
      }

      const prevId = options.excludeLayoutConfig?.[section];
      const freshPool = prevId && compatPro.length > 1 ? compatPro.filter((id) => id !== prevId) : compatPro;
      const legacyCompat =
        freshPool.length === 0
          ? compatibleVariantsForSection(section, style, layoutConfig, attemptTheme, variantIds(section))
          : [];

      const finalPool = freshPool.length > 0 ? freshPool : legacyCompat;
      layoutConfig[section] = finalPool.length > 0 ? pick(rng, finalPool) : defaultVariantId(section);
    }

    const report = validatePage({
      layoutConfig,
      themeConfig: attemptTheme,
      sectionOrder,
      primaryColor,
    });

    if (report.ok) {
      bestLayout = layoutConfig;
      bestTheme = attemptTheme;
      break;
    }
  }

  // Deterministic zero-violation fallback if 64 stochastic draws hit an unusual edge constraint
  if (!bestLayout) {
    bestTheme = {
      ...baseTheme,
      headlineTreatment: "headline_none",
    };
    bestLayout = {
      navbar: "navbar_pro1",
      hero: "hero_pro1",
      features: "features_pro4",
      steps: "steps_pro2",
      mentor: "mentor_pro2",
      stats: "stats_pro2",
      testimonials: "testimonials_pro2",
      offer: "offer_pro4",
      faq: "faq_pro2",
      cta: "cta_pro2",
      footer: "footer_pro1",
      ...Object.fromEntries(EXTRA_SECTION_KEYS.map((k) => [k, defaultVariantId(k)])),
    };
  }

  const contentConfig = buildProContent(rng, niche, archetype, {
    brandName: partner.name ?? options.brief?.brandName,
    tagline: partner.tagline ?? options.brief?.tagline,
    ...options.brief,
  });

  return {
    seed,
    layoutConfig: bestLayout,
    contentConfig,
    themeConfig: bestTheme,
    sectionOrder,
    archetype,
    templateId: template.id,
    artDirection,
    variantConfig,
  };
}

/**
 * Picks layout, content, theme and section order.
 * Same seed in, same page out. Default archetype is `"webinar"`, preserving all existing callers.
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

  if (options.pro !== false && (options.pro || options.archetype || options.brief || isProLibraryEnabled())) {
    return generateProPartnerPage(partner, { ...options, seed });
  }

  const rng = mulberry32(seed);
  const layoutConfig = Object.fromEntries(
    SECTION_KEYS.map((k) => [k, variantId(k, 1 + Math.floor(rng() * VARIANT_COUNTS[k]))])
  ) as LayoutConfig;
  const contentConfig = buildContent((key) => Math.floor(rng() * CONTENT_POOLS[key].length));
  const themeConfig = pickTheme(rng);
  const sectionOrder = pickSectionOrder(rng, (partner.testimonials?.length ?? 0) > 0);
  contentConfig.stats = { ...contentConfig.stats, items: randomStats(rng) };
  themeConfig.backdrop = pick(rng, RANDOM_BACKDROPS);
  themeConfig.surface = pick(rng, RANDOM_SURFACES);

  return { seed, layoutConfig, contentConfig, themeConfig, sectionOrder };
}
