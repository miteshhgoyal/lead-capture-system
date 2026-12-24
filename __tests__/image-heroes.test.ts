import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ImageHero } from "../components/landing/sections/hero-image";
import { resolvePage } from "../components/landing/page-context";
import { subadminMayAccess } from "../lib/admin-token";
import { DEFAULT_SETTINGS } from "../lib/defaults";
import { Partner } from "../lib/models/Partner";
import { generateProPartnerPage } from "../lib/page-builder/generate";
import { analyzeHeroPixels } from "../lib/page-builder/hero-image-analysis";
import {
  EMPTY_HERO_MEDIA,
  HeroImageSaveSchema,
  IMAGE_HEROES,
  pickHeroCombo,
  resolveHeroImage,
  resolveHeroPosition,
  supportsImage,
  type HeroImage,
  type HeroMedia,
} from "../lib/page-builder/image-heroes";
import { applySectionVariant, applyStyleToLayout, undoSectionVariant } from "../lib/page-builder/section-ops";
import { PRO_STYLES } from "../lib/page-builder/styles";

const cutout: HeroImage = { id: "cut", url: "/uploads/cut.webp", width: 800, height: 1200, kind: "cutout" };
const photo: HeroImage = { id: "pic", url: "/uploads/pic.webp", width: 1600, height: 900, kind: "photo", focusX: 0.2 };
const media = (images: HeroImage[], patch: Partial<HeroMedia> = {}): HeroMedia => ({
  ...EMPTY_HERO_MEDIA,
  images,
  activeImageId: images[0]?.id ?? null,
  ...patch,
});
const plan = generateProPartnerPage({ theme: { primaryColor: "#004fec" } }, { seed: 7 });

function render(variantId: string, heroMedia: HeroMedia) {
  const page = resolvePage({
    partner: { name: "Asha Rao", slug: "asha", heroMedia },
    settings: DEFAULT_SETTINGS,
    isCustomPartner: true,
    plan: { ...plan, layoutConfig: { ...plan.layoutConfig, hero: variantId } },
    preview: true,
  });
  return renderToString(createElement(ImageHero, { content: page.content.hero, ctx: page.ctx }));
}

/** width x height RGBA, opaque only inside the box. */
function pixels(w: number, h: number, box: { x: number; y: number; w: number; h: number }) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) d.set([120, 90, 60, 255], (y * w + x) * 4);
  return d;
}

describe("image heroes", () => {
  it("detects a cutout and trims its empty border", () => {
    const d = pixels(40, 50, { x: 10, y: 5, w: 16, h: 30 });
    d[3] = 255; // one stray pixel in the corner must not stop the trim
    const r = analyzeHeroPixels(d, 40, 50);
    assert.equal(r.kind, "cutout");
    assert.deepEqual(r.bounds, { x: 10, y: 5, width: 16, height: 30 });
  });

  it("keeps an opaque photo whole, including one with small clear corners", () => {
    const d = pixels(40, 50, { x: 0, y: 0, w: 40, h: 50 });
    assert.deepEqual(analyzeHeroPixels(d, 40, 50), { kind: "photo", bounds: { x: 0, y: 0, width: 40, height: 50 }, focusX: 0.5 });
    for (const p of [0, 1, 38, 39]) d[p * 4 + 3] = 0;
    assert.equal(analyzeHeroPixels(d, 40, 50).kind, "photo");
  });

  it("finds an off-centre subject and gives the text the emptier side", () => {
    const d = pixels(60, 40, { x: 0, y: 0, w: 60, h: 40 });
    for (let y = 10; y < 40; y++) for (let x = 42; x < 54; x++) d.set([20, 20, 20, 255], (y * 60 + x) * 4);
    const { focusX } = analyzeHeroPixels(d, 60, 40);
    assert.ok(focusX > 0.7 && focusX < 0.9);
    const full = IMAGE_HEROES[5];
    assert.equal(resolveHeroPosition(full, media([photo]), { ...photo, focusX }), "right");
    assert.equal(resolveHeroPosition(full, media([photo]), photo), "left");
  });

  it("allows photos only in layouts 1, 2, 6 and 7, and honours the manual override", () => {
    assert.deepEqual(IMAGE_HEROES.filter((h) => supportsImage(h, photo)).map((h) => h.id), ["hero_img1", "hero_img2", "hero_img6", "hero_img7"]);
    assert.ok(IMAGE_HEROES.every((h) => supportsImage(h, cutout)));
    assert.ok(IMAGE_HEROES.every((h) => supportsImage(h, { ...photo, kindOverride: "cutout" })));
    assert.equal(resolveHeroImage(IMAGE_HEROES[2], media([photo])), null);
    assert.equal(resolveHeroImage(IMAGE_HEROES[2], media([photo, cutout]))?.id, "cut");
  });

  it("shuffles to a compatible pair that differs from the current one", () => {
    const m = media([cutout, photo]);
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      const c = pickHeroCombo(m, { variantId: "hero_img1", imageId: "cut" }, seed)!;
      assert.ok(!(c.variantId === "hero_img1" && c.imageId === "cut"));
      assert.ok(supportsImage(IMAGE_HEROES.find((h) => h.id === c.variantId)!, m.images.find((i) => i.id === c.imageId)!));
      seen.add(`${c.variantId}:${c.imageId}`);
    }
    assert.equal(seen.size, 11);
    assert.equal(m.images.length, 2);
    assert.equal(pickHeroCombo(media([]), {}), null);
  });

  for (const spec of IMAGE_HEROES) {
    it(`${spec.label} renders with its images, and as text only without one`, () => {
      for (const img of spec.photo ? [cutout, photo] : [cutout]) {
        const html = render(spec.id, media([img]));
        assert.ok(html.includes(img.url));
        assert.ok(html.includes(`data-layout="${spec.layout}"`));
        const [hero, form] = html.split("</section>");
        assert.ok(!hero.includes("lead-form"), "the hero must not hold the form");
        assert.ok(form.includes('id="lead-form"'), "the form section follows the hero");
        assert.ok(!html.includes("undefined") && !html.includes("NaN"));
      }
      const empty = render(spec.id, media([]));
      assert.ok(!empty.includes("<img") && empty.includes("<h1") && empty.includes('id="lead-form"'));
    });
  }

  it("fits the section controls: apply, undo, and survive a style switch", () => {
    const state = { layoutConfig: plan.layoutConfig, themeConfig: plan.themeConfig, primaryColor: "#004fec" };
    const applied = applySectionVariant(state, "hero", "hero_img4");
    assert.ok(applied.ok);
    const next = { ...state, layoutConfig: applied.layoutConfig, sectionHistory: applied.sectionHistory };
    const styled = applyStyleToLayout(next, PRO_STYLES[0].id);
    assert.ok(styled.ok && styled.layoutConfig.hero === "hero_img4");
    const undone = undoSectionVariant(next, "hero");
    assert.ok(undone.ok && undone.layoutConfig.hero === plan.layoutConfig.hero);
    assert.equal(applySectionVariant(state, "features", "hero_img4").ok, false);
  });

  it("validates what is saved and keeps it on the partner", () => {
    const body = { variantId: "hero_img5", media: media([cutout]) };
    assert.ok(HeroImageSaveSchema.safeParse(body).success);
    const bad = (patch: object) => HeroImageSaveSchema.safeParse({ ...body, ...patch }).success;
    assert.equal(bad({ variantId: "hero_1" }), false);
    assert.equal(bad({ media: media([{ ...cutout, url: "javascript:alert(1)" }]) }), false);
    assert.equal(bad({ media: media([cutout, cutout]) }), false);
    assert.equal(bad({ media: media([cutout], { activeImageId: "gone" }) }), false);
    const p = new Partner({ name: "A", slug: "a", heroMedia: body.media });
    assert.equal(p.heroMedia?.images[0].url, cutout.url);
  });

  it("is reachable by sub-admins like the other partner routes", () => {
    assert.ok(subadminMayAccess("/api/admin/partners/abc/hero-image"));
  });
});
