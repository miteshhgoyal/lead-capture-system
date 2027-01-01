import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { previewUrl } from "../components/landing/pro/LayoutPreviewDrawer";
import type { IPartner } from "../lib/models/Partner";
import { buildDraftPage, parseDraft, parseSeed } from "../lib/page-builder/draft";
import { generateProPartnerPage } from "../lib/page-builder/generate";
import { draftPartnerPage } from "../lib/page-builder/persist";

const saved = generateProPartnerPage({ name: "Asha Rao" }, { seed: 41 });
const partner = { _id: "0".repeat(24), name: "Asha Rao", slug: "asha", theme: { primaryColor: "#0f766e" }, lockedSections: [], ...saved } as unknown as IPartner;
const query = (url: string) => parseDraft(Object.fromEntries(new URL(url, "http://localhost").searchParams));

describe("layout previews before publishing", () => {
  it("publishes exactly the shuffled page that was previewed", async () => {
    const shown = await buildDraftPage(partner, query(previewUrl({ kind: "page", seed: 4000000000 })));
    assert.ok(shown.ok);
    // The publish routes pass the same seed through the same function.
    assert.deepEqual(shown.page, draftPartnerPage(partner, { pro: true, archetype: undefined, seed: parseSeed(4000000000) }));
    assert.notDeepEqual(shown.page.layoutConfig, saved.layoutConfig);
  });

  it("keeps locked sections in a previewed shuffle", async () => {
    const locked = { ...partner, lockedSections: ["footer"] } as IPartner;
    const shown = await buildDraftPage(locked, { seed: 7 });
    assert.ok(shown.ok);
    assert.equal(shown.page.layoutConfig.footer, saved.layoutConfig.footer);
  });

  it("changes only the chosen section, and leaves the saved page alone", async () => {
    const before = structuredClone(saved.layoutConfig);
    const shown = await buildDraftPage(partner, query(previewUrl({ kind: "section", section: "hero", variantId: "hero_pro24" })));
    assert.ok(shown.ok);
    assert.deepEqual(shown.page.layoutConfig, { ...before, hero: "hero_pro24" });
    assert.deepEqual(partner.layoutConfig, before);
  });

  it("previews a style, and reports a layout that does not exist", async () => {
    const style = await buildDraftPage(partner, query(previewUrl({ kind: "style", styleId: "editorial-journal" })));
    assert.ok(style.ok);
    assert.equal(style.page.themeConfig.styleId, "editorial-journal");
    assert.equal((await buildDraftPage(partner, { section: "hero", variantId: "hero_pro999" })).ok, false);
  });

  it("ignores broken addresses", () => {
    for (const bad of ["-1", "1.5", "abc", "99999999999", 4294967296, null]) assert.equal(parseSeed(bad), undefined, String(bad));
    assert.equal(parseDraft({ section: "bogus", variant: "x" }).section, undefined);
    assert.equal(previewUrl(null, "abc"), "/partner/page-preview?partner=abc");
  });
});
