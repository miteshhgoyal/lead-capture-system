import { z } from "zod";
import { checkPageCompatibility, compatibleVariantsForSection } from "./compatibility";
import { findImageHero, IMAGE_HEROES } from "./image-heroes";
import { PRO_MOTION_PRESETS } from "./motion-presets";
import { entriesForSection, findRegistryEntry, isInteractiveVariant } from "./pro-registry";
import { mulberry32, pick, randomSeed } from "./prng";
import { findStyleSpec } from "./styles";
import {
  ALL_SECTION_KEYS,
  defaultVariantId,
  variantIds,
  type LayoutConfig,
  type PartnerPageConfig,
  type SectionHistoryMap,
  type SectionKey,
  type ThemeConfig,
} from "./types";
import { isValidIntroVideoUrl } from "./video";

export const SectionKeySchema = z.enum(ALL_SECTION_KEYS);

export const SectionShuffleInputSchema = z.object({
  section: SectionKeySchema,
  action: z.enum(["preview", "apply", "undo", "reset", "lock", "unlock", "style"]).default("preview"),
  exclude: z.array(z.string().trim().min(1).max(64)).max(20).optional(),
  variantId: z.string().trim().min(1).max(64).optional(),
  styleId: z.string().trim().min(1).max(64).optional(),
  seed: z.number().int().optional(),
});

export const SectionChooseInputSchema = z.object({
  section: SectionKeySchema.optional(),
  variantId: z.string().trim().min(1).max(64).optional(),
  styleId: z.string().trim().min(1).max(64).optional(),
  preview: z.boolean().optional(),
});

export const TestimonialsSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1, "Testimonial name is required").max(80),
      role: z.string().trim().max(80).optional(),
      quote: z.string().trim().min(10, "Testimonial is too short").max(400),
    })
  )
  .max(6, "At most 6 testimonials allowed");

const optionalHttpLink = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => v === "" || (/^https?:\/\//i.test(v) && z.string().url().safeParse(v).success),
    "Link must start with http:// or https://"
  )
  .optional();

export const SocialLinksSchema = z.object({
  youtube: optionalHttpLink,
  instagram: optionalHttpLink,
  twitter: optionalHttpLink,
  website: optionalHttpLink,
});

export const IntroVideoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isValidIntroVideoUrl(v), "Only YouTube, Vimeo, or Cloudinary video URLs are supported");

export interface VariantOptionMeta {
  id: string;
  label: string;
  description: string;
  isPro: boolean;
  /** Answers the pointer, a tap or the scroll: listed in its own group in the picker. */
  interactive?: boolean;
}

export interface PartnerLayoutState {
  layoutConfig: LayoutConfig;
  themeConfig: ThemeConfig;
  originalLayoutConfig?: Partial<LayoutConfig> | null;
  sectionHistory?: SectionHistoryMap | null;
  lockedSections?: SectionKey[] | null;
  primaryColor?: string | null;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  navbar: "Navbar",
  hero: "Hero",
  features: "Features",
  steps: "Steps",
  mentor: "Mentor",
  stats: "Stats",
  testimonials: "Testimonials",
  offer: "Offer",
  faq: "FAQ",
  topics: "Topic strip",
  audience: "Who it is for",
  outcomes: "Outcomes",
  compare: "Before and after",
  agenda: "Agenda",
  cta: "CTA",
  footer: "Footer",
};

export function describeVariant(id: string, section: SectionKey): VariantOptionMeta {
  const pro = findRegistryEntry(id);
  if (pro) {
    return {
      id: pro.id,
      label: pro.name,
      description: pro.inspiredBy,
      isPro: true,
      ...(isInteractiveVariant(pro.id) ? { interactive: true } : {}),
    };
  }
  const imageHero = findImageHero(id);
  if (imageHero) return { id, label: imageHero.label, description: imageHero.description, isPro: false };
  const num = id.split("_")[1] ?? id;
  return {
    id,
    label: `${SECTION_LABELS[section]} Classic ${num}`,
    description: "Legacy variant preset",
    isPro: false,
  };
}

/**
 * Returns every variant for `section` compatible with the page's current style & other sections.
 * When `themeConfig.styleId` is set, returns compatible Pro variants (or compatible legacy variants if no Pro fit).
 */
export function getAvailableVariantsForSection(
  section: SectionKey,
  state: PartnerLayoutState
): VariantOptionMeta[] {
  const style = findStyleSpec(state.themeConfig.styleId);
  const proIds = entriesForSection(section).map((e) => e.id);
  const legacyIds = variantIds(section);

  if (style) {
    const compatPro = compatibleVariantsForSection(section, style, state.layoutConfig, state.themeConfig, proIds);
    const compatLegacy = compatibleVariantsForSection(section, style, state.layoutConfig, state.themeConfig, legacyIds);
    const chosenIds = compatPro.length > 0 ? compatPro : compatLegacy;
    return chosenIds.map((id) => describeVariant(id, section));
  }

  return [...proIds, ...legacyIds].map((id) => describeVariant(id, section));
}

export type NextVariantResult =
  | {
      ok: true;
      variant: VariantOptionMeta;
      available: VariantOptionMeta[];
      relaxedHistory: boolean;
    }
  | {
      ok: false;
      reason: "no_other_compatible_variant";
      message: string;
      available: VariantOptionMeta[];
    };

/**
 * Draws a compatible variant for `section` excluding the active variant and the last 3 used in `sectionHistory[section]`.
 * Never touches other sections, order, palette, fonts, or copy.
 */
export function pickNextSectionVariant(
  state: PartnerLayoutState,
  section: SectionKey,
  options: { exclude?: readonly string[]; seed?: number } = {}
): NextVariantResult {
  const current = state.layoutConfig[section] ?? defaultVariantId(section);
  const available = getAvailableVariantsForSection(section, state);
  const recentHistory = (state.sectionHistory?.[section] ?? []).slice(-3);
  const extraExclude = options.exclude ?? [];

  const strictExclude = new Set<string>([current, ...recentHistory, ...extraExclude]);
  const strictCandidates = available.filter((v) => !strictExclude.has(v.id));

  const rng = mulberry32(options.seed ?? randomSeed());

  if (strictCandidates.length > 0) {
    return {
      ok: true,
      variant: pick(rng, strictCandidates),
      available,
      relaxedHistory: false,
    };
  }

  // If fewer than 4 compatible variants exist and history fills them, relax history while still excluding current & explicit previews.
  const relaxedExclude = new Set<string>([current, ...extraExclude]);
  const relaxedCandidates = available.filter((v) => !relaxedExclude.has(v.id));
  if (relaxedCandidates.length > 0) {
    return {
      ok: true,
      variant: pick(rng, relaxedCandidates),
      available,
      relaxedHistory: true,
    };
  }

  return {
    ok: false,
    reason: "no_other_compatible_variant",
    message: `No other compatible variant is available for ${SECTION_LABELS[section]} in this style.`,
    available,
  };
}

export type SectionApplyResult =
  | {
      ok: true;
      layoutConfig: LayoutConfig;
      sectionHistory: SectionHistoryMap;
      originalLayoutConfig: Partial<LayoutConfig>;
    }
  | {
      ok: false;
      error: string;
    };

/** Validates compatibility and updates ONLY `layoutConfig[section]` + appends previous variant to history. */
export function applySectionVariant(
  state: PartnerLayoutState,
  section: SectionKey,
  nextVariantId: string
): SectionApplyResult {
  const validIds = new Set([
    ...variantIds(section),
    ...entriesForSection(section).map((e) => e.id),
    ...(section === "hero" ? IMAGE_HEROES.map((h) => h.id) : []),
  ]);
  if (!validIds.has(nextVariantId)) {
    return { ok: false, error: `Unknown variant "${nextVariantId}" for section "${section}".` };
  }

  const nextLayout: LayoutConfig = { ...state.layoutConfig, [section]: nextVariantId };
  const compat = checkPageCompatibility({
    layoutConfig: nextLayout,
    themeConfig: state.themeConfig,
    primaryColor: state.primaryColor ?? undefined,
  });
  if (!compat.ok) {
    return { ok: false, error: compat.issues[0]?.message ?? "Selected variant is incompatible with current page style." };
  }

  const prev = state.layoutConfig[section];
  const prevHist = state.sectionHistory?.[section] ?? [];
  const nextHist = prev && prev !== nextVariantId ? [...prevHist, prev].slice(-10) : prevHist;
  const originalLayoutConfig: Partial<LayoutConfig> = {
    ...(state.originalLayoutConfig ?? {}),
    [section]: state.originalLayoutConfig?.[section] ?? state.layoutConfig[section],
  };

  return {
    ok: true,
    layoutConfig: nextLayout,
    sectionHistory: { ...(state.sectionHistory ?? {}), [section]: nextHist },
    originalLayoutConfig,
  };
}

/** Pops the most recent variant from `sectionHistory[section]` cleanly. */
export function undoSectionVariant(state: PartnerLayoutState, section: SectionKey): SectionApplyResult {
  const hist = state.sectionHistory?.[section] ?? [];
  if (hist.length === 0) {
    return { ok: false, error: `Nothing to undo for ${SECTION_LABELS[section]}.` };
  }
  const target = hist[hist.length - 1];
  const nextLayout: LayoutConfig = { ...state.layoutConfig, [section]: target };
  const compat = checkPageCompatibility({
    layoutConfig: nextLayout,
    themeConfig: state.themeConfig,
    primaryColor: state.primaryColor ?? undefined,
  });
  if (!compat.ok) {
    return { ok: false, error: compat.issues[0]?.message ?? "Previous variant is incompatible with the active style." };
  }
  return {
    ok: true,
    layoutConfig: nextLayout,
    sectionHistory: { ...(state.sectionHistory ?? {}), [section]: hist.slice(0, -1) },
    originalLayoutConfig: state.originalLayoutConfig ?? {},
  };
}

/** Restores `originalLayoutConfig[section]` (or `${section}_1` fallback). */
export function resetSectionVariant(state: PartnerLayoutState, section: SectionKey): SectionApplyResult {
  const target = state.originalLayoutConfig?.[section] ?? defaultVariantId(section);
  if (target === state.layoutConfig[section]) {
    return {
      ok: true,
      layoutConfig: { ...state.layoutConfig },
      sectionHistory: { ...(state.sectionHistory ?? {}) },
      originalLayoutConfig: state.originalLayoutConfig ?? {},
    };
  }
  return applySectionVariant(state, section, target);
}

/** Switches the page to a curated Pro style and resolves only sections incompatible with that style. */
export function applyStyleToLayout(
  state: PartnerLayoutState,
  styleId: string
):
  | { ok: true; themeConfig: ThemeConfig; layoutConfig: LayoutConfig }
  | { ok: false; error: string } {
  const style = findStyleSpec(styleId);
  if (!style) return { ok: false, error: `Unknown style "${styleId}".` };

  const motionSpec = PRO_MOTION_PRESETS[style.motionPreset];
  const nextTheme: ThemeConfig = {
    ...state.themeConfig,
    paletteId: style.paletteIds[0] ?? state.themeConfig.paletteId,
    radius: style.radius,
    buttonStyle: style.buttonStyle,
    typeStyle: style.typeStyle,
    animationStyle: motionSpec?.baseAnimationStyle ?? state.themeConfig.animationStyle,
    backdrop: style.backdrop,
    surface: style.surface,
    styleId: style.id,
    fontPairing: style.fontPairing,
    headlineTreatment: style.headlineTreatments[0] ?? "headline_none",
    motionPreset: style.motionPreset,
    mode: style.defaultMode,
  };

  const nextLayout: LayoutConfig = { ...state.layoutConfig };
  const locked = new Set(state.lockedSections ?? []);

  for (const section of ALL_SECTION_KEYS) {
    if (!nextLayout[section]) continue;
    // Image heroes are drawn from theme tokens only, so they fit every style.
    if (section === "hero" && findImageHero(nextLayout.hero)) continue;
    const proIds = entriesForSection(section).map((e) => e.id);
    const compatPro = compatibleVariantsForSection(section, style, nextLayout, nextTheme, proIds);
    const currentIsCompatible = compatPro.includes(nextLayout[section]);

    // Preserve current section if locked or already a compatible pro variant for this style
    if ((locked.has(section) && compatibleVariantsForSection(section, style, nextLayout, nextTheme, [nextLayout[section]]).length > 0) || currentIsCompatible) {
      continue;
    }

    if (compatPro.length > 0) {
      nextLayout[section] = compatPro[0];
    } else {
      const legacyIds = variantIds(section);
      const compatLegacy = compatibleVariantsForSection(section, style, nextLayout, nextTheme, legacyIds);
      nextLayout[section] = compatLegacy[0] ?? defaultVariantId(section);
    }
  }

  return { ok: true, themeConfig: nextTheme, layoutConfig: nextLayout };
}

/** Respects partner `lockedSections` during a full-page shuffle whenever the locked variant remains compatible. */
export function preserveLockedSections(
  generated: PartnerPageConfig,
  existing: { layoutConfig?: Partial<LayoutConfig> | null; lockedSections?: SectionKey[] | null; primaryColor?: string | null }
): PartnerPageConfig {
  const locked = existing.lockedSections ?? [];
  if (locked.length === 0 || !existing.layoutConfig) return generated;

  const layoutConfig: LayoutConfig = { ...generated.layoutConfig };
  for (const section of locked) {
    const savedVariant = existing.layoutConfig[section];
    if (!savedVariant) continue;
    const candidateLayout: LayoutConfig = { ...layoutConfig, [section]: savedVariant };
    const report = checkPageCompatibility({
      layoutConfig: candidateLayout,
      themeConfig: generated.themeConfig,
      primaryColor: existing.primaryColor ?? undefined,
    });
    if (report.ok) {
      layoutConfig[section] = savedVariant;
    }
  }
  return { ...generated, layoutConfig };
}
