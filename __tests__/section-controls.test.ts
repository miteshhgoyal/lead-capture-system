import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST as partnerSectionShufflePost } from "../app/api/partner/page/section-shuffle/route";
import { POST as partnerSectionChoosePost } from "../app/api/partner/page/section-choose/route";
import { Partner } from "../lib/models/Partner";
import { checkPageCompatibility } from "../lib/page-builder/compatibility";
import { generateProPartnerPage } from "../lib/page-builder/generate";
import {
  applySectionVariant,
  applyStyleToLayout,
  getAvailableVariantsForSection,
  IntroVideoUrlSchema,
  pickNextSectionVariant,
  preserveLockedSections,
  resetSectionVariant,
  SectionChooseInputSchema,
  SectionShuffleInputSchema,
  SocialLinksSchema,
  TestimonialsSchema,
  undoSectionVariant,
  type PartnerLayoutState,
} from "../lib/page-builder/section-ops";
import { PartnerSelfUpdateSchema } from "../lib/validation/partner-portal";
import { PartnerSchema } from "../lib/validation/partner";
import { SECTION_KEYS } from "../lib/page-builder/types";

function makeProState(seed = 101, styleId = "editorial-journal"): PartnerLayoutState {
  const plan = generateProPartnerPage({ theme: { primaryColor: "#004fec" } }, { seed, styleId });
  return {
    layoutConfig: { ...plan.layoutConfig },
    themeConfig: { ...plan.themeConfig },
    originalLayoutConfig: { ...plan.layoutConfig },
    sectionHistory: {},
    lockedSections: [],
    primaryColor: "#004fec",
  };
}

describe("Phase 4 Section Controls, Auth, Validation & Compatibility", () => {
  it("validates section shuffle & choose Zod schemas strictly", () => {
    assert.equal(SectionShuffleInputSchema.safeParse({ section: "hero", action: "preview" }).success, true);
    assert.equal(SectionShuffleInputSchema.safeParse({ section: "bogus", action: "preview" }).success, false);
    assert.equal(SectionChooseInputSchema.safeParse({ section: "features", variantId: "features_pro1" }).success, true);
    assert.equal(SectionChooseInputSchema.safeParse({ section: "bogus", variantId: "features_pro1" }).success, false);
  });

  it("enforces testimonials max 6, intro video allowlist, and http(s) social links", () => {
    const validSix = Array.from({ length: 6 }, (_, i) => ({
      name: `Student ${i + 1}`,
      quote: "Very structured framework with zero distractions.",
    }));
    assert.equal(TestimonialsSchema.safeParse(validSix).success, true);
    assert.equal(TestimonialsSchema.safeParse([...validSix, validSix[0]]).success, false);

    assert.equal(IntroVideoUrlSchema.safeParse("https://www.youtube.com/watch?v=dQw4w9WgXcQ").success, true);
    assert.equal(IntroVideoUrlSchema.safeParse("https://vimeo.com/123456").success, true);
    assert.equal(IntroVideoUrlSchema.safeParse("https://res.cloudinary.com/demo/video/upload/intro.mp4").success, true);
    assert.equal(IntroVideoUrlSchema.safeParse("https://evil.example.com/video.mp4").success, false);
    assert.equal(IntroVideoUrlSchema.safeParse("javascript:alert(1)").success, false);

    assert.equal(
      SocialLinksSchema.safeParse({
        youtube: "https://youtube.com/@mentor",
        instagram: "https://instagram.com/mentor",
        twitter: "",
        website: "https://example.org",
      }).success,
      true
    );
    assert.equal(SocialLinksSchema.safeParse({ website: "javascript:alert(1)" }).success, false);

    assert.equal(
      PartnerSelfUpdateSchema.safeParse({
        introVideoUrl: "https://youtu.be/abc12345",
        socialLinks: { youtube: "https://youtube.com/@ok" },
        testimonials: validSix,
      }).success,
      true
    );
    assert.equal(
      PartnerSchema.safeParse({
        name: "Aman",
        slug: "aman-pro",
        email: "aman@example.com",
        phoneCountryCode: "+91",
        phoneNumber: "9876543210",
        telegramLink: "https://t.me/aman",
        introVideoUrl: "https://vimeo.com/77777",
        socialLinks: { instagram: "https://instagram.com/aman" },
        testimonials: validSix,
      }).success,
      true
    );
  });

  it("Partner Mongoose schema keeps originalLayoutConfig, sectionHistory, lockedSections, introVideoUrl, socialLinks", () => {
    const p = new Partner({
      name: "Aman",
      slug: "aman-ops",
      telegramLink: "https://t.me/aman",
      introVideoUrl: "https://vimeo.com/42000",
      socialLinks: { youtube: "https://youtube.com/@aman", website: "https://aman.in" },
      lockedSections: ["hero", "offer"],
      originalLayoutConfig: { hero: "hero_pro1" },
      sectionHistory: { hero: ["hero_pro1"] },
    });
    assert.equal(p.introVideoUrl, "https://vimeo.com/42000");
    assert.equal(p.socialLinks?.youtube, "https://youtube.com/@aman");
    assert.deepStrictEqual(Array.from(p.lockedSections ?? []), ["hero", "offer"]);
  });

  it("rejects cross-origin partner section requests with 403", async () => {
    const req1 = new Request("http://localhost:3000/api/partner/page/section-shuffle", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://attacker.example" },
      body: JSON.stringify({ section: "hero", action: "preview" }),
    });
    const res1 = await partnerSectionShufflePost(req1);
    assert.equal(res1.status, 403);

    const req2 = new Request("http://localhost:3000/api/partner/page/section-choose", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://attacker.example" },
      body: JSON.stringify({ section: "hero", variantId: "hero_pro1" }),
    });
    const res2 = await partnerSectionChoosePost(req2);
    assert.equal(res2.status, 403);
  });

  it("applySectionVariant updates ONLY the requested section and preserves all other sections & theme", () => {
    const state = makeProState(202, "editorial-journal");
    const available = getAvailableVariantsForSection("steps", state);
    const target = available.find((v) => v.id !== state.layoutConfig.steps)?.id;
    assert.ok(target, "expected another compatible variant");
    const before = { ...state.layoutConfig };

    const res = applySectionVariant(state, "steps", target);
    assert.equal(res.ok, true);
    if (!res.ok) return;

    assert.equal(res.layoutConfig.steps, target);
    for (const key of SECTION_KEYS) {
      if (key !== "steps") {
        assert.equal(res.layoutConfig[key], before[key], `Section ${key} must remain untouched`);
      }
    }
    assert.deepStrictEqual(res.sectionHistory.steps, [before.steps]);
  });

  it("rejects mood-mismatched or incompatible variant choices", () => {
    const state = makeProState(303, "studio-minimal");
    // features_pro2 has moods [playful, bold, technical, cinematic] which clashes with studio-minimal [minimal, editorial]
    const res = applySectionVariant(state, "features", "features_pro2");
    assert.equal(res.ok, false);
  });

  it("shuffle excludes current + last 3 used variants and notices when no alternative exists", () => {
    const base = makeProState(404, "terminal-blueprint");
    const available = getAvailableVariantsForSection("steps", base);
    assert.ok(available.length >= 2);

    // Put remaining variants in last-3 history; pickNextSectionVariant handles both multi-variant & single-variant cases
    const pick1 = pickNextSectionVariant(base, "steps", { seed: 99 });
    assert.equal(pick1.ok, true);
    if (pick1.ok) {
      assert.notEqual(pick1.variant.id, base.layoutConfig.steps);
    }

    // If we exclude every compatible variant except current, it explicitly reports no_other_compatible_variant
    const others = available.map((v) => v.id).filter((id) => id !== base.layoutConfig.steps);
    const exhausted = pickNextSectionVariant(base, "steps", { exclude: others });
    assert.equal(exhausted.ok, false);
    if (!exhausted.ok) {
      assert.equal(exhausted.reason, "no_other_compatible_variant");
    }

    // Also test history exclusion when >= 5 variants exist (legacy style allows all variants for features)
    const legacyState: PartnerLayoutState = {
      layoutConfig: { ...base.layoutConfig, features: "features_1" },
      themeConfig: { ...base.themeConfig, styleId: undefined },
    };
    legacyState.sectionHistory = { features: ["features_2", "features_3", "features_4"] };
    for (let s = 1; s <= 20; s++) {
      const p = pickNextSectionVariant(legacyState, "features", { seed: s });
      assert.equal(p.ok, true);
      if (p.ok) {
        assert.ok(
          !["features_1", "features_2", "features_3", "features_4"].includes(p.variant.id),
          `Picked excluded history/current variant: ${p.variant.id}`
        );
      }
    }
  });

  it("supports undo and reset to original without mutating other sections", () => {
    const state = makeProState(505, "editorial-journal");
    const originalStep = state.layoutConfig.steps;
    const altStep =
      getAvailableVariantsForSection("steps", state).find((v) => v.id !== originalStep)?.id ?? "steps_1";

    const step1 = applySectionVariant(state, "steps", altStep);
    assert.equal(step1.ok, true);
    if (!step1.ok) return;

    const afterApply: PartnerLayoutState = {
      ...state,
      layoutConfig: step1.layoutConfig,
      sectionHistory: step1.sectionHistory,
      originalLayoutConfig: step1.originalLayoutConfig,
    };

    const undone = undoSectionVariant(afterApply, "steps");
    assert.equal(undone.ok, true);
    if (!undone.ok) return;
    assert.equal(undone.layoutConfig.steps, originalStep);

    const resetRes = resetSectionVariant(afterApply, "steps");
    assert.equal(resetRes.ok, true);
    if (!resetRes.ok) return;
    assert.equal(resetRes.layoutConfig.steps, originalStep);
  });

  it("preserveLockedSections keeps locked sections during full-page shuffle when compatible", () => {
    const state = makeProState(606, "interactive-lab");
    const newlyGenerated = generateProPartnerPage({ theme: { primaryColor: "#004fec" } }, { seed: 999, styleId: "interactive-lab" });
    const merged = preserveLockedSections(newlyGenerated, {
      layoutConfig: { ...state.layoutConfig, footer: "footer_pro2" },
      lockedSections: ["footer"],
      primaryColor: "#004fec",
    });
    assert.equal(merged.layoutConfig.footer, "footer_pro2");
  });

  it("applyStyleToLayout transitions cleanly across all 7 styles with zero compatibility issues", () => {
    let state = makeProState(707, "editorial-journal");
    for (const styleId of [
      "studio-minimal",
      "terminal-blueprint",
      "cinema-stage",
      "warm-atelier",
      "bold-campus",
      "interactive-lab",
    ]) {
      const switched = applyStyleToLayout(state, styleId);
      assert.equal(switched.ok, true);
      if (!switched.ok) continue;
      const compat = checkPageCompatibility({
        layoutConfig: switched.layoutConfig,
        themeConfig: switched.themeConfig,
        primaryColor: "#004fec",
      });
      assert.equal(compat.ok, true, `Switching to ${styleId} produced issues: ${compat.issues.map((i) => i.message).join(", ")}`);
      state = { ...state, layoutConfig: switched.layoutConfig, themeConfig: switched.themeConfig };
    }
  });
});
