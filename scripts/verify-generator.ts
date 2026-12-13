import assert from "node:assert/strict";
import { resolvePage } from "../components/landing/page-context";
import { PRO_SECTION_VARIANTS, SECTION_VARIANTS } from "../components/landing/registry";
import { DEFAULT_SETTINGS } from "../lib/defaults";
import { validatePage } from "../lib/page-builder/compatibility";
import { lintContentObject } from "../lib/page-builder/copy-lint";
import { generatePartnerPage, generateProPartnerPage } from "../lib/page-builder/generate";
import { getStructuralMeta } from "../lib/page-builder/pro-registry";
import { collectMarqueeSections, SKELETON_TEMPLATES } from "../lib/page-builder/rhythm";
import { PRO_STYLES } from "../lib/page-builder/styles";
import { LEGACY_THEME } from "../lib/page-builder/theme";
import { ARCHETYPES, SECTION_KEYS, type Archetype } from "../lib/page-builder/types";
import { getExposedAxesCount, resolveVariant } from "../lib/page-builder/variants";

const SEEDS_PER_ARCHETYPE = 200;

const SAMPLE_BRIEFS: Record<Archetype, { brandName: string; tagline: string; offer: string; primaryCta: string }> = {
  webinar: { brandName: "Apex Study", tagline: "Master Structured Decision Making Live", offer: "Free live walkthrough with Q&A.", primaryCta: "Reserve Seat" },
  "dev-tool": { brandName: "Kestrel CLI", tagline: "Deterministic Builds In Milliseconds", offer: "Zero-dependency typed bundler & watch daemon.", primaryCta: "Install CLI" },
  "consumer-app": { brandName: "Folio Note", tagline: "A Quiet Shelf For Daily Thinking", offer: "Offline-first encrypted notes across devices.", primaryCta: "Download App" },
  portfolio: { brandName: "Aarav Studio", tagline: "Interfaces Built With Editorial Restraint", offer: "Principal-led design systems & TypeScript UI.", primaryCta: "Start Project" },
  "local-service": { brandName: "Northside Mechanical", tagline: "Same-Day Home Repairs. Upfront Flat Quotes", offer: "Licensed metro dispatch with 24-month warranty.", primaryCta: "Call Dispatch" },
  "editorial-luxury": { brandName: "Sable Atelier", tagline: "Objects Shaped For Quiet Permanence", offer: "Small-batch oak-bark leather & cast brass.", primaryCta: "Request Catalogue" },
};

function allRegisteredSections(section: keyof typeof SECTION_VARIANTS, id: string): boolean {
  return Boolean(
    (PRO_SECTION_VARIANTS[section] as Record<string, unknown>)[id] ||
      (SECTION_VARIANTS[section] as Record<string, unknown>)[id]
  );
}

console.log("=== Generator v2 Verification ===");

const exposedAxes = getExposedAxesCount();
const familyCount = PRO_STYLES.length;
const darkFamilyCount = PRO_STYLES.filter((s) => s.defaultMode === "dark").length;
console.log(`Families: ${familyCount} (${darkFamilyCount} dark-first) | Exposed variant axes: ${exposedAxes}`);
assert.ok(exposedAxes >= 40, `Expected >=40 exposed axes, got ${exposedAxes}`);
assert.ok(familyCount >= 10, `Expected >=10 aesthetic families, got ${familyCount}`);
assert.ok(darkFamilyCount >= 3, `Expected >=3 dark families, got ${darkFamilyCount}`);

for (const arch of ARCHETYPES) {
  assert.ok(SKELETON_TEMPLATES[arch].length >= 4, `Expected >=4 templates for ${arch}`);
}

let totalDark = 0;
let totalPages = 0;
const darkByArch: Record<Archetype, number> = {
  webinar: 0,
  "dev-tool": 0,
  "consumer-app": 0,
  portfolio: 0,
  "local-service": 0,
  "editorial-luxury": 0,
};

for (const arch of ARCHETYPES) {
  const heroes = new Set<string>();
  const combos = new Set<string>();
  const sampleBrief = SAMPLE_BRIEFS[arch];

  for (let i = 0; i < SEEDS_PER_ARCHETYPE; i++) {
    const seed = (i * 2654435761 + arch.length * 97 + 17) >>> 0;
    const testimonials = i % 2 === 0 ? [{ name: "Riya Verma", role: "Client", quote: "Direct execution with zero noise." }] : [];

    const page = generateProPartnerPage(
      {
        name: sampleBrief.brandName,
        tagline: sampleBrief.tagline,
        theme: { primaryColor: ["#004fec", "#fef08a", "#0f766e", "#be123c"][i % 4] },
        testimonials,
      },
      {
        seed,
        archetype: arch,
        brief: { archetype: arch, ctaMode: arch === "webinar" ? "form" : arch === "local-service" ? "call" : arch === "portfolio" || arch === "editorial-luxury" ? "button" : "email", ...sampleBrief },
      }
    );

    // 1. Determinism check on first 10 seeds per archetype
    if (i < 10) {
      const replay = generateProPartnerPage(
        {
          name: sampleBrief.brandName,
          tagline: sampleBrief.tagline,
          theme: { primaryColor: ["#004fec", "#fef08a", "#0f766e", "#be123c"][i % 4] },
          testimonials,
        },
        {
          seed,
          archetype: arch,
          brief: { archetype: arch, ctaMode: arch === "webinar" ? "form" : arch === "local-service" ? "call" : arch === "portfolio" || arch === "editorial-luxury" ? "button" : "email", ...sampleBrief },
        }
      );
      assert.deepStrictEqual(page, replay, `Non-deterministic output for ${arch} seed=${seed}`);
    }

    // 2. Validator assertions
    const report = validatePage({
      layoutConfig: page.layoutConfig,
      themeConfig: page.themeConfig,
      sectionOrder: page.sectionOrder,
    });
    assert.equal(report.ok, true, `${arch} seed=${seed} failed validatePage: ${report.issues.map((x) => `${x.code}:${x.message}`).join("; ")}`);

    // 3. Variant & section resolution check
    for (const k of SECTION_KEYS) {
      assert.ok(allRegisteredSections(k, page.layoutConfig[k]), `Missing registry component ${k}: ${page.layoutConfig[k]}`);
    }
    const resolvedStage = resolveVariant("hero_pro7", page.variantConfig);
    assert.ok(resolvedStage.stageMode !== undefined);

    // 4. Uniqueness & marquee limit check across rendered sections
    const marquees = collectMarqueeSections(page.layoutConfig, page.sectionOrder);
    assert.ok(marquees.length <= 1, `${arch} seed=${seed} rendered ${marquees.length} marquees: ${marquees.join(",")}`);

    const seenUnique = new Set<string>();
    for (const sk of page.sectionOrder) {
      const meta = getStructuralMeta(page.layoutConfig[sk] ?? "");
      if (meta.unique && meta.unique !== "marquee" && meta.unique !== "chart-mix") {
        assert.equal(seenUnique.has(meta.unique), false, `${arch} seed=${seed} duplicated unique widget ${meta.unique}`);
        seenUnique.add(meta.unique);
      }
    }

    // 5. Inverted band check
    const activeInverted = (page.themeConfig.invertedSections ?? []).filter((k) => page.sectionOrder.includes(k));
    assert.ok(activeInverted.length >= 1, `${arch} seed=${seed} missing inverted band`);

    // 6. Copy-lint check on generated ContentConfig AND resolved PageContext
    const hits = lintContentObject(page.contentConfig, arch);
    assert.equal(hits.length, 0, `${arch} seed=${seed} copy-lint failures: ${JSON.stringify(hits)}`);

    const resolved = resolvePage({
      partner: { name: sampleBrief.brandName, tagline: sampleBrief.tagline, testimonials },
      settings: DEFAULT_SETTINGS,
      isCustomPartner: true,
      plan: page,
    });
    const ctxHits = lintContentObject(
      {
        trustLine: resolved.ctx.trustLine,
        disclaimer: resolved.ctx.disclaimer,
        faqs: resolved.ctx.faqs,
        mentorBio: resolved.ctx.mentorBio,
      },
      arch
    );
    assert.equal(ctxHits.length, 0, `${arch} seed=${seed} ctx copy-lint failures: ${JSON.stringify(ctxHits)}`);

    heroes.add(page.layoutConfig.hero);
    combos.add(`${page.themeConfig.styleId}|${page.templateId}|${page.layoutConfig.hero}|${page.themeConfig.headlineTreatment}`);

    totalPages++;
    if (page.themeConfig.mode === "dark") {
      totalDark++;
      darkByArch[arch]++;
    }
  }

  const darkPct = (darkByArch[arch] / SEEDS_PER_ARCHETYPE) * 100;
  console.log(
    `[${arch}] heroes=${heroes.size} | distinct_combos=${combos.size}/${SEEDS_PER_ARCHETYPE} | dark=${darkPct.toFixed(1)}%`
  );
  assert.ok(heroes.size >= 6, `${arch}: expected >=6 hero variants used, got ${heroes.size}`);
  assert.ok(combos.size >= 150, `${arch}: expected >=150 distinct combos in 200 seeds, got ${combos.size}`);
  if (arch === "dev-tool" || arch === "editorial-luxury") {
    assert.ok(darkPct >= 40, `${arch}: expected >=40% dark pages, got ${darkPct.toFixed(1)}%`);
  }
}

const overallDarkPct = (totalDark / totalPages) * 100;
console.log(`Overall dark share: ${overallDarkPct.toFixed(1)}% (${totalDark}/${totalPages})`);
assert.ok(overallDarkPct >= 25, `Expected >=25% dark pages overall, got ${overallDarkPct.toFixed(1)}%`);

// Legacy backward compatibility fixture check
const legacyPage = generatePartnerPage({}, { legacy: true, seed: 0 });
const resolvedLegacy = resolvePage({ settings: DEFAULT_SETTINGS, isCustomPartner: false, plan: legacyPage });
assert.equal(resolvedLegacy.ctx.archetype, "webinar");
assert.equal(resolvedLegacy.ctx.variantConfig, undefined);
assert.deepStrictEqual(resolveVariant("blueprint" in legacyPage.themeConfig ? "headline_blueprint" : "headline_blueprint", undefined), {
  intro: "none",
  lineStyle: "dashed",
  align: "left",
  guides: true,
});
assert.equal(LEGACY_THEME.paletteId, "legacy");

console.log("ALL verify:generator CHECKS PASSED");
