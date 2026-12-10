import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, deriveAccessibleTokens } from "../lib/page-builder/contrast";
import { checkPageCompatibility } from "../lib/page-builder/compatibility";
import { isProLibraryEnabled } from "../lib/page-builder/flags";
import { PRO_REGISTRY } from "../lib/page-builder/pro-registry";
import { PRO_STYLES } from "../lib/page-builder/styles";
import { LEGACY_THEME } from "../lib/page-builder/theme";
import { SECTION_KEYS, type LayoutConfig, type ThemeConfig } from "../lib/page-builder/types";

const baseLayout = (): LayoutConfig =>
  Object.fromEntries(SECTION_KEYS.map((k) => [k, `${k}_1`])) as LayoutConfig;

describe("ENABLE_PRO_LIBRARY flag", () => {
  it("defaults to false when unset", () => {
    const prev = process.env.ENABLE_PRO_LIBRARY;
    delete process.env.ENABLE_PRO_LIBRARY;
    assert.equal(isProLibraryEnabled(), false);
    process.env.ENABLE_PRO_LIBRARY = "true";
    assert.equal(isProLibraryEnabled(), true);
    if (prev === undefined) delete process.env.ENABLE_PRO_LIBRARY;
    else process.env.ENABLE_PRO_LIBRARY = prev;
  });
});

describe("contrast guard", () => {
  const testColors = ["#004fec", "#fef08a", "#0a0a0a", "#10b981", "#f97316"];
  for (const hex of testColors) {
    for (const mode of ["light", "dark"] as const) {
      it(`ensures >=4.5:1 text and >=3:1 UI for ${hex} in ${mode} mode`, () => {
        const bg = mode === "light" ? "#ffffff" : "#05060d";
        const tokens = deriveAccessibleTokens(hex, mode);
        assert.ok(contrastRatio(tokens.accentText, bg) >= 4.5, `text ratio failed for ${hex}`);
        assert.ok(contrastRatio(tokens.accentUi, bg) >= 3.0, `ui ratio failed for ${hex}`);
        assert.ok(contrastRatio(tokens.accentInk, tokens.accentUi) >= 4.5, `ink-on-accent failed for ${hex}`);
      });
    }
  }
});

describe("compatibility checker", () => {
  it("accepts a coherent style configuration", () => {
    const style = PRO_STYLES[0]; // editorial-journal
    const theme: ThemeConfig = {
      ...LEGACY_THEME,
      styleId: style.id,
      backdrop: style.backdrop,
      headlineTreatment: "headline_editorial",
      fontPairing: style.fontPairing,
      motionPreset: style.motionPreset,
    };
    const report = checkPageCompatibility({ layoutConfig: baseLayout(), themeConfig: theme, primaryColor: "#fef08a" });
    assert.equal(report.ok, true, JSON.stringify(report.issues));
  });

  it("rejects mood mismatches", () => {
    const theme: ThemeConfig = {
      ...LEGACY_THEME,
      styleId: "studio-minimal", // minimal, editorial
      backdrop: "blueprint", // technical, minimal -> ok; test headline_rotating (bold, playful, technical, cinematic)
      headlineTreatment: "headline_rotating",
    };
    const report = checkPageCompatibility({ layoutConfig: baseLayout(), themeConfig: theme });
    assert.equal(report.ok, false);
    assert.ok(report.issues.some((i) => i.code === "MOOD_MISMATCH"));
  });

  it("rejects multiple headline treatments and heroics in hero viewport", () => {
    const theme: ThemeConfig = {
      ...LEGACY_THEME,
      styleId: "bold-campus",
      backdrop: "grid",
      headlineTreatment: "headline_rotating", // heroic
    };
    const report = checkPageCompatibility({
      layoutConfig: baseLayout(),
      themeConfig: theme,
      extraComponentIds: ["headline_seal", "visual_module-deck"],
    });
    assert.equal(report.ok, false);
    assert.ok(report.issues.some((i) => i.code === "HEADLINE_CONFLICT"));
    assert.ok(report.issues.some((i) => i.code === "VIEWPORT_ATTENTION_OVERLOAD"));
  });

  it("rejects direct conflicts between module deck and orbit ring", () => {
    const theme: ThemeConfig = {
      ...LEGACY_THEME,
      styleId: "bold-campus",
      backdrop: "grid",
    };
    const report = checkPageCompatibility({
      layoutConfig: baseLayout(),
      themeConfig: theme,
      extraComponentIds: ["visual_module-deck", "visual_orbit-ring"],
    });
    assert.equal(report.ok, false);
    assert.ok(report.issues.some((i) => i.code === "DIRECT_CONFLICT"));
  });

  it("registry entries have unique ids and valid metadata", () => {
    const ids = PRO_REGISTRY.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const e of PRO_REGISTRY) {
      assert.ok(e.moods.length > 0, e.id);
      assert.ok(e.niches.length > 0, e.id);
      assert.ok(e.inspiredBy.length > 0, e.id);
    }
  });
});
