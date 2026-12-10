import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkPageCompatibility } from "../lib/page-builder/compatibility";
import { generatePartnerPage, generateProPartnerPage } from "../lib/page-builder/generate";
import { buildProContent } from "../lib/page-builder/pro-pools";
import { mulberry32 } from "../lib/page-builder/prng";
import { findPlaceholders, PLACEHOLDER_KEYS } from "../lib/page-builder/resolve";
import { PRO_STYLES } from "../lib/page-builder/styles";
import type { NicheTag } from "../lib/page-builder/types";

const NICHES: readonly NicheTag[] = ["trading", "coding", "exams", "design", "creator", "general"];
const TEST_COLORS = ["#004fec", "#fef08a", "#0a0a0a"] as const;

describe("Pro Generator & Property Check", () => {
  it("keeps legacy generatePartnerPage invariant when ENABLE_PRO_LIBRARY is unset", () => {
    const prev = process.env.ENABLE_PRO_LIBRARY;
    delete process.env.ENABLE_PRO_LIBRARY;
    try {
      const a = generatePartnerPage({}, { seed: 424242 });
      const b = generatePartnerPage({}, { seed: 424242 });
      assert.deepStrictEqual(a, b);
      assert.equal(a.themeConfig.styleId, undefined);
      assert.match(a.layoutConfig.hero, /^hero_\d+$/);
    } finally {
      if (prev !== undefined) process.env.ENABLE_PRO_LIBRARY = prev;
    }
  });

  it("10,000 random seeds across niches and test colors produce zero compatibility violations", () => {
    for (let i = 0; i < 10_000; i++) {
      const seed = (i * 2654435761 + 17) >>> 0;
      const niche = NICHES[i % NICHES.length];
      const primaryColor = TEST_COLORS[i % TEST_COLORS.length];
      const plan = generateProPartnerPage(
        {
          theme: { primaryColor },
          testimonials: i % 3 === 0 ? [{ name: "Learner", quote: "Practical structure." }] : [],
        },
        { seed, niche }
      );

      const report = checkPageCompatibility({
        layoutConfig: plan.layoutConfig,
        themeConfig: plan.themeConfig,
        primaryColor,
        extraComponentIds: Object.values(plan.themeConfig.proWidgets ?? {}),
      });

      assert.equal(
        report.ok,
        true,
        `Seed ${seed} (niche=${niche}, style=${plan.themeConfig.styleId}, color=${primaryColor}) failed: ${report.issues
          .map((x) => `${x.code}: ${x.message}`)
          .join("; ")}`
      );
      assert.ok(plan.themeConfig.styleId, "Pro page must assign a styleId");
      assert.ok(plan.themeConfig.fontPairing, "Pro page must assign a fontPairing");
    }
  });

  it("covers all 7 curated styles cleanly when requested explicitly", () => {
    for (const style of PRO_STYLES) {
      const plan = generateProPartnerPage({}, { seed: 777, styleId: style.id, niche: style.niches[0] });
      assert.equal(plan.themeConfig.styleId, style.id);
      const report = checkPageCompatibility({
        layoutConfig: plan.layoutConfig,
        themeConfig: plan.themeConfig,
        primaryColor: "#004fec",
      });
      assert.equal(report.ok, true, `Explicit style ${style.id} invalid: ${report.issues.map((x) => x.message).join(", ")}`);
    }
  });

  it("neutral niche copy pools use only valid placeholder keys and zero fabricated metrics", () => {
    for (const niche of NICHES) {
      const content = buildProContent(mulberry32(12345), niche);
      const keys = findPlaceholders(content);
      for (const key of keys) {
        assert.ok(
          (PLACEHOLDER_KEYS as readonly string[]).includes(key),
          `Unknown placeholder {{${key}}} in pro pool for niche ${niche}`
        );
      }
      for (const stat of content.stats.items) {
        assert.equal(stat.end, undefined, `Stat "${stat.label}" should not use fabricated animated counter`);
        assert.ok(stat.text && !/60,?000|4\.9|Students Mentored/i.test(stat.text + stat.label));
      }
    }
  });
});
