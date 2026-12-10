import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { HeroHeadline } from "../components/landing/pro/headlines/HeroHeadline";

const HEADLINE_TREATMENTS = [
  "headline_none",
  "headline_editorial",
  "headline_rotating",
  "headline_proximity",
  "headline_blueprint",
  "headline_seal",
] as const;

describe("Pro Group 1: headline treatments SSR", () => {
  for (const treatment of HEADLINE_TREATMENTS) {
    it(`renders ${treatment} cleanly with accessible h1`, () => {
      const html = renderToString(
        createElement(HeroHeadline, {
          treatment,
          headline: "Master Price Action With Structure",
          eyebrow: "FREE MASTERCLASS",
        })
      );
      assert.ok(html.includes("<h1"), `${treatment} missing <h1>`);
      assert.ok(html.includes("Master Price Action"), `${treatment} missing headline text`);
      assert.ok(!html.includes("undefined"), `${treatment} leaked undefined`);
    });
  }
});
