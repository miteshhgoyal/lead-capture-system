import { contrastRatio, deriveAccessibleTokens } from "./contrast";
import { backdropRegistryId, findRegistryEntry, getStructuralMeta, type RegistryEntry } from "./pro-registry";
import { findStyleSpec, FONT_PAIRINGS, type StyleSpec } from "./styles";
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
    | "CONTRAST_FAILURE"
    | "NEEDS_VARIABLE_FONT"
    | "PAIR_CLASH"
    | "DUPLICATE_UNIQUE_WIDGET"
    | "MARQUEE_LIMIT"
    | "SCROLL_EXPAND_POSITION"
    | "ADJACENT_HEAVY_OR_MOMENT"
    | "ADJACENT_CHARTS"
    | "INVERTED_BAND_RULE";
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
  sectionOrder?: readonly SectionKey[];
}

/**
 * Enforces all Taste System composition and rhythm rules on a page configuration.
 * Legacy pages (without `themeConfig.styleId`) skip style-mood checks cleanly.
 */
export function checkPageCompatibility(input: CompatibilityInput): CompatibilityReport {
  const { layoutConfig, themeConfig, primaryColor, extraComponentIds = [], sectionOrder } = input;
  const issues: CompatibilityIssue[] = [];
  const style = findStyleSpec(themeConfig.styleId);

  if (themeConfig.styleId && !style) {
    issues.push({
      code: "UNKNOWN_STYLE",
      message: `Style "${themeConfig.styleId}" does not exist in PRO_STYLES.`,
    });
  }

  const orderedKeys: readonly SectionKey[] = sectionOrder ?? SECTION_KEYS;
  const activeIds: string[] = [];
  for (const key of orderedKeys) {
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

  // 7. Variable font requirement for ProximityWeightHeadline
  if (themeConfig.headlineTreatment === "headline_proximity" && themeConfig.fontPairing) {
    const pairing = FONT_PAIRINGS[themeConfig.fontPairing];
    if (pairing && !pairing.hasVariableDisplayWeight) {
      issues.push({
        code: "NEEDS_VARIABLE_FONT",
        message: `headline_proximity requires a variable weight display font (got ${themeConfig.fontPairing}).`,
        items: ["headline_proximity", themeConfig.fontPairing],
      });
    }
  }

  // 8. Pair clash rules (ASCII vs CursorGrid/Blueprint/Grid backdrop; Warp vs Orbit/ModuleDeck)
  const bd = themeConfig.backdrop;
  const isGridLikeBackdrop = bd === "graph-paper" || bd === "blueprint" || bd === "grid" || bd === "fine-grid" || bd === "cross-grid";
  const heroIsAscii =
    layoutConfig.hero === "hero_pro7" &&
    themeConfig.variantConfig?.hero_pro7?.stageMode === "ascii-monogram";
  if (isGridLikeBackdrop && (activeSet.has("visual_ascii-monogram") || heroIsAscii)) {
    issues.push({
      code: "PAIR_CLASH",
      message: `ASCII monogram visual clashes with grid backdrop "${bd}".`,
      items: [String(bd), "ascii-monogram"],
    });
  }
  if (themeConfig.headlineTreatment === "headline_warp" && (layoutConfig.hero === "hero_pro4" || layoutConfig.hero === "hero_pro2")) {
    issues.push({
      code: "PAIR_CLASH",
      message: `headline_warp cannot pair with ${layoutConfig.hero}.`,
      items: ["headline_warp", layoutConfig.hero],
    });
  }

  // 9. Global uniqueness & max 1 marquee across active sections
  const uniqueOwners = new Map<string, string[]>();
  let marqueeCount = 0;
  for (const key of orderedKeys) {
    const vid = layoutConfig[key];
    if (!vid) continue;
    const meta = getStructuralMeta(vid);
    if (meta.unique === "marquee") {
      marqueeCount++;
    } else if (meta.unique && meta.unique !== "chart-mix") {
      const list = uniqueOwners.get(meta.unique) ?? [];
      list.push(vid);
      uniqueOwners.set(meta.unique, list);
    }
  }
  for (const extraId of extraComponentIds) {
    const meta = getStructuralMeta(extraId);
    if (meta.unique === "marquee") {
      marqueeCount++;
    } else if (meta.unique && meta.unique !== "chart-mix") {
      const list = uniqueOwners.get(meta.unique) ?? [];
      list.push(extraId);
      uniqueOwners.set(meta.unique, list);
    }
  }

  if (marqueeCount > 1) {
    issues.push({
      code: "MARQUEE_LIMIT",
      message: `At most 1 marquee is allowed per page, found ${marqueeCount}.`,
    });
  }
  for (const [tag, owners] of uniqueOwners) {
    if (owners.length > 1) {
      issues.push({
        code: "DUPLICATE_UNIQUE_WIDGET",
        message: `Unique widget "${tag}" appears multiple times: ${owners.join(", ")}.`,
        items: owners,
      });
    }
  }

  // 10. ScrollExpandFrame ordering & hero deck/ring co-occurrence rule
  if (sectionOrder) {
    const mentorIdx = sectionOrder.indexOf("mentor");
    if (layoutConfig.mentor === "mentor_pro1") {
      if (mentorIdx >= 0 && mentorIdx < 3) {
        issues.push({
          code: "SCROLL_EXPAND_POSITION",
          message: `ScrollExpandFrame (mentor_pro1) must never appear in the first 2 sections (found at index ${mentorIdx}).`,
          items: ["mentor_pro1"],
        });
      }
      if (layoutConfig.hero === "hero_pro2" || layoutConfig.hero === "hero_pro4") {
        issues.push({
          code: "SCROLL_EXPAND_POSITION",
          message: `ScrollExpandFrame cannot co-occur with hero visual deck/ring (${layoutConfig.hero}).`,
          items: ["mentor_pro1", layoutConfig.hero],
        });
      }
    }

    // 11. Adjacency rules (no two heavy/moment sections adjacent; no two charts adjacent)
    for (let i = 0; i < sectionOrder.length - 1; i++) {
      const k1 = sectionOrder[i];
      const k2 = sectionOrder[i + 1];
      const v1 = layoutConfig[k1] ?? "";
      const v2 = layoutConfig[k2] ?? "";
      const m1 = getStructuralMeta(v1);
      const m2 = getStructuralMeta(v2);

      if (m1.weight === "heavy" && m2.weight === "heavy") {
        issues.push({
          code: "ADJACENT_HEAVY_OR_MOMENT",
          message: `Adjacent heavy sections "${v1}" and "${v2}".`,
          items: [v1, v2],
        });
      }
      if (m1.attention === "moment" && m2.attention === "moment") {
        issues.push({
          code: "ADJACENT_HEAVY_OR_MOMENT",
          message: `Adjacent moment sections "${v1}" and "${v2}".`,
          items: [v1, v2],
        });
      }
      if (m1.unique === "chart-mix" && m2.unique === "chart-mix") {
        issues.push({
          code: "ADJACENT_CHARTS",
          message: `Adjacent chart widgets "${v1}" and "${v2}".`,
          items: [v1, v2],
        });
      }
    }

    // 12. Inverted bands rule (when contrast plan/invertedSections is tracked on v2 page)
    if (themeConfig.invertedSections !== undefined) {
      const activeInverted = themeConfig.invertedSections.filter(
        (k) => sectionOrder.includes(k) && k !== "navbar" && k !== "footer"
      );
      if (themeConfig.contrastPlan !== "none-after-hero" && activeInverted.length === 0) {
        issues.push({
          code: "INVERTED_BAND_RULE",
          message: "Page must include at least one inverted full-bleed band.",
        });
      }
      for (let i = 0; i < sectionOrder.length - 1; i++) {
        if (activeInverted.includes(sectionOrder[i]) && activeInverted.includes(sectionOrder[i + 1])) {
          issues.push({
            code: "INVERTED_BAND_RULE",
            message: `Inverted bands "${sectionOrder[i]}" and "${sectionOrder[i + 1]}" cannot be adjacent.`,
            items: [sectionOrder[i], sectionOrder[i + 1]],
          });
        }
      }
    }
  }

  // 13. Contrast guard check on partner primaryColor (when provided)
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

/** Filters candidate section variants compatible with a given style and existing layout. */
export function compatibleVariantsForSection(
  section: SectionKey,
  style: StyleSpec,
  currentLayout: LayoutConfig,
  themeConfig: ThemeConfig,
  candidates: readonly string[],
  sectionOrder?: readonly SectionKey[]
): string[] {
  return candidates.filter((candidate) => {
    const testLayout: LayoutConfig = { ...currentLayout, [section]: candidate };
    return checkPageCompatibility({ layoutConfig: testLayout, themeConfig, sectionOrder }).ok;
  });
}

/** Alias exporting final whole-page validation clearly for tests & scripts. */
export function validatePage(plan: {
  layoutConfig: LayoutConfig;
  themeConfig: ThemeConfig;
  sectionOrder: readonly SectionKey[];
  primaryColor?: string;
}): CompatibilityReport {
  return checkPageCompatibility({
    layoutConfig: plan.layoutConfig,
    themeConfig: plan.themeConfig,
    sectionOrder: plan.sectionOrder,
    primaryColor: plan.primaryColor,
  });
}
