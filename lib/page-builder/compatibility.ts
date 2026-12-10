import { contrastRatio, deriveAccessibleTokens } from "./contrast";
import { backdropRegistryId, findRegistryEntry, type RegistryEntry } from "./pro-registry";
import { findStyleSpec, type StyleSpec } from "./styles";
import { SECTION_KEYS, type Backdrop, type LayoutConfig, type SectionKey, type ThemeConfig } from "./types";

export interface CompatibilityIssue {
  code:
    | "UNKNOWN_STYLE"
    | "MOOD_MISMATCH"
    | "TOO_MANY_HEAVY"
    | "HEAVY_ABOVE_FOLD"
    | "HEADLINE_CONFLICT"
    | "VIEWPORT_ATTENTION_OVERLOAD"
    | "DIRECT_CONFLICT"
    | "CONTRAST_FAILURE";
  message: string;
  items?: string[];
}

export interface CompatibilityReport {
  ok: boolean;
  issues: CompatibilityIssue[];
  style: StyleSpec | null;
}

function sharesMood(entry: RegistryEntry, style: StyleSpec): boolean {
  return entry.moods.some((m) => style.moods.includes(m));
}

export interface CompatibilityInput {
  layoutConfig: LayoutConfig;
  themeConfig: ThemeConfig;
  primaryColor?: string;
  extraComponentIds?: readonly string[];
}

/**
 * Enforces all Taste System composition rules on a page configuration.
 * Legacy pages (without `themeConfig.styleId`) skip style-mood checks and are always valid.
 */
export function checkPageCompatibility(input: CompatibilityInput): CompatibilityReport {
  const { layoutConfig, themeConfig, primaryColor, extraComponentIds = [] } = input;
  const issues: CompatibilityIssue[] = [];
  const style = findStyleSpec(themeConfig.styleId);

  if (themeConfig.styleId && !style) {
    issues.push({
      code: "UNKNOWN_STYLE",
      message: `Style "${themeConfig.styleId}" does not exist in PRO_STYLES.`,
    });
  }

  // Collect all registered pro IDs active on the page
  const activeIds: string[] = [];
  for (const key of SECTION_KEYS) {
    const vid = layoutConfig[key];
    if (vid && findRegistryEntry(vid)) activeIds.push(vid);
  }
  const bdId = backdropRegistryId(themeConfig.backdrop as Backdrop | undefined);
  if (bdId && findRegistryEntry(bdId)) activeIds.push(bdId);
  if (themeConfig.headlineTreatment && findRegistryEntry(themeConfig.headlineTreatment)) {
    activeIds.push(themeConfig.headlineTreatment);
  }
  for (const id of extraComponentIds) {
    if (findRegistryEntry(id)) activeIds.push(id);
  }

  const entries = activeIds.map((id) => findRegistryEntry(id)!);

  // 1. Single style mood coherence
  if (style) {
    for (const entry of entries) {
      if (!sharesMood(entry, style)) {
        issues.push({
          code: "MOOD_MISMATCH",
          message: `"${entry.id}" moods [${entry.moods.join(", ")}] do not match style "${style.id}" moods [${style.moods.join(", ")}].`,
          items: [entry.id, style.id],
        });
      }
    }
  }

  // 2. Max one heavy island per page
  const heavyEntries = entries.filter((e) => e.costTier === "heavy");
  if (heavyEntries.length > 1) {
    issues.push({
      code: "TOO_MANY_HEAVY",
      message: `At most 1 heavy island is allowed per page, found ${heavyEntries.length}.`,
      items: heavyEntries.map((e) => e.id),
    });
  }

  // 3. Never heavy above the fold on mobile
  for (const entry of heavyEntries) {
    if (entry.aboveFoldSafe || entry.mobileBehavior === "full") {
      issues.push({
        code: "HEAVY_ABOVE_FOLD",
        message: `Heavy entry "${entry.id}" must declare aboveFoldSafe=false and non-full mobile fallback.`,
        items: [entry.id],
      });
    }
  }

  // 4. At most one headline treatment
  const headlineEntries = entries.filter((e) => e.slot === "hero-headline");
  if (headlineEntries.length > 1) {
    issues.push({
      code: "HEADLINE_CONFLICT",
      message: `Only one headline treatment is allowed per page, found ${headlineEntries.map((e) => e.id).join(", ")}.`,
      items: headlineEntries.map((e) => e.id),
    });
  }

  // 5. Max one attention-grabbing ("heroic") effect in the above-fold hero viewport
  const heroViewportEntries = entries.filter(
    (e) => e.slot === "hero-bg" || e.slot === "hero-headline" || e.slot === "hero-visual"
  );
  const heroicInHero = heroViewportEntries.filter((e) => e.attentionLevel === "heroic");
  if (heroicInHero.length > 1) {
    issues.push({
      code: "VIEWPORT_ATTENTION_OVERLOAD",
      message: `Max 1 heroic attention effect in hero viewport, found: ${heroicInHero.map((e) => e.id).join(", ")}.`,
      items: heroicInHero.map((e) => e.id),
    });
  }

  // 6. Symmetric conflict matrix
  const activeSet = new Set(activeIds);
  for (const entry of entries) {
    for (const conflictId of entry.conflicts) {
      if (activeSet.has(conflictId)) {
        issues.push({
          code: "DIRECT_CONFLICT",
          message: `"${entry.id}" conflicts with "${conflictId}".`,
          items: [entry.id, conflictId],
        });
      }
    }
  }

  // 7. Contrast guard check on partner primaryColor (when provided)
  if (primaryColor) {
    for (const mode of ["light", "dark"] as const) {
      const tokens = deriveAccessibleTokens(primaryColor, mode);
      const bg = mode === "light" ? "#ffffff" : "#05060d";
      const textRatio = contrastRatio(tokens.accentText, bg);
      const uiRatio = contrastRatio(tokens.accentUi, bg);
      const inkRatio = contrastRatio(tokens.accentInk, tokens.accentUi);
      if (textRatio < 4.5 || uiRatio < 3.0 || inkRatio < 4.5) {
        issues.push({
          code: "CONTRAST_FAILURE",
          message: `Contrast guard failed in ${mode} mode for ${primaryColor} (text=${textRatio.toFixed(2)}, ui=${uiRatio.toFixed(2)}, ink=${inkRatio.toFixed(2)}).`,
        });
      }
    }
  }

  return { ok: issues.length === 0, issues, style };
}

/** Filters candidate pro section variants compatible with a given style and existing layout. */
export function compatibleVariantsForSection(
  section: SectionKey,
  style: StyleSpec,
  currentLayout: LayoutConfig,
  themeConfig: ThemeConfig,
  candidates: readonly string[]
): string[] {
  return candidates.filter((candidate) => {
    const testLayout: LayoutConfig = { ...currentLayout, [section]: candidate };
    return checkPageCompatibility({ layoutConfig: testLayout, themeConfig }).ok;
  });
}
