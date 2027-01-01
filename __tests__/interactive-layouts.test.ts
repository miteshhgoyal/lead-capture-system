import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRO_SECTION_VARIANTS } from "../components/landing/registry";
import { generateProPartnerPage } from "../lib/page-builder/generate";
import { isCanvasVariant, isInteractiveVariant, PRO_REGISTRY } from "../lib/page-builder/pro-registry";
import { applySectionVariant, getAvailableVariantsForSection, pickNextSectionVariant, type PartnerLayoutState } from "../lib/page-builder/section-ops";
import { PRO_STYLES } from "../lib/page-builder/styles";
import type { SectionKey } from "../lib/page-builder/types";

const interactive = PRO_REGISTRY.filter((e) => isInteractiveVariant(e.id));
const pages = Array.from({ length: 300 }, (_, i) => generateProPartnerPage({ name: "Asha Rao" }, { seed: i * 7919 + 3 }));
const stateOf = (page: (typeof pages)[number]): PartnerLayoutState => ({ layoutConfig: page.layoutConfig, themeConfig: page.themeConfig });

describe("interactive partner layouts", () => {
  it("has a component for every registered layout", () => {
    assert.equal(interactive.length, 30);
    for (const e of interactive) {
      assert.ok((PRO_SECTION_VARIANTS[e.section as SectionKey] as Record<string, unknown>)[e.id], e.id);
    }
  });

  it("serves the sections a minimal page keeps", () => {
    for (const [section, least] of [["hero", 9], ["navbar", 2], ["footer", 2]] as const) {
      assert.ok(interactive.filter((e) => e.section === section).length >= least, section);
    }
  });

  it("can be picked by hand in every style", () => {
    for (const style of PRO_STYLES) {
      const page = pages.find((p) => p.themeConfig.styleId === style.id);
      if (!page) continue;
      const offered = getAvailableVariantsForSection("hero", stateOf(page)).filter((v) => v.interactive);
      assert.equal(offered.length, 9, style.id);
      const applied = applySectionVariant(stateOf(page), "hero", "hero_pro20");
      assert.ok(applied.ok, style.id);
    }
  });

  it("all come up in the full shuffle, beside the earlier layouts", () => {
    const used = new Set(pages.flatMap((p) => p.sectionOrder.map((k) => p.layoutConfig[k])));
    const missing = interactive.filter((e) => e.section !== "testimonials" && !used.has(e.id)).map((e) => e.id);
    assert.deepEqual(missing, []);
    const share = pages.filter((p) => isInteractiveVariant(p.layoutConfig.hero)).length / pages.length;
    assert.ok(share > 0.35 && share < 0.8, `interactive hero share ${share}`);
  });

  it("comes up in the single-section shuffle", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const next = pickNextSectionVariant(stateOf(pages[0]), "hero", { seed });
      if (next.ok) seen.add(next.variant.id);
    }
    assert.ok([...seen].some(isInteractiveVariant));
    assert.ok([...seen].some((id) => !isInteractiveVariant(id)));
  });

  it("never puts two live canvases on one shuffled page", () => {
    for (const page of pages) {
      const live = page.sectionOrder.map((k) => page.layoutConfig[k] ?? "").filter(isCanvasVariant);
      assert.ok(live.length <= 1, live.join(", "));
    }
  });

  it("stays clear of our own landing page's look", () => {
    for (const f of ["hero", "body", "close"]) {
      const source = readFileSync(`components/landing/pro/sections/${f}-interactive.tsx`, "utf8");
      assert.doesNotMatch(source, /LightPillar|WebThreads|ScrollStack|partner-landing|site-type|className="[^"]*\bhand\b/);
      assert.doesNotMatch(source, /#[0-9a-f]{6}\b/i, "colours must come from the partner's theme");
    }
  });
});
