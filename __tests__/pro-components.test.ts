import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { HeroHeadline } from "../components/landing/pro/headlines/HeroHeadline";
import { ModuleCardDeck } from "../components/landing/pro/visuals/ModuleCardDeck";
import { OrbitCardRing } from "../components/landing/pro/visuals/OrbitCardRing";
import { ScrollExpandFrame } from "../components/landing/pro/visuals/ScrollExpandFrame";
import { WorkshopTicketPass } from "../components/landing/pro/visuals/WorkshopTicketPass";
import { AsciiMonogramAccent } from "../components/landing/pro/visuals/AsciiMonogramAccent";
import { TestimonialReactions } from "../components/landing/pro/proof/TestimonialReactions";
import { HelpfulToggle } from "../components/landing/pro/proof/HelpfulToggle";
import { DeliverablesStack } from "../components/landing/pro/proof/DeliverablesStack";
import { SyllabusCoverageMeter } from "../components/landing/pro/widgets/SyllabusCoverageMeter";
import { SkillMixChart } from "../components/landing/pro/widgets/SkillMixChart";
import { CourseCompareSwap } from "../components/landing/pro/widgets/CourseCompareSwap";
import { OutcomeChecklistDeck } from "../components/landing/pro/widgets/OutcomeChecklistDeck";
import { DisciplineCurveCard } from "../components/landing/pro/widgets/DisciplineCurveCard";
import { CurvedOutcomeMarquee } from "../components/landing/pro/widgets/CurvedOutcomeMarquee";
import { KeywordCascade } from "../components/landing/pro/widgets/KeywordCascade";
import { ScrollRulerProgress } from "../components/landing/pro/widgets/ScrollRulerProgress";
import { isValidIntroVideoUrl, parseIntroVideoUrl } from "../lib/page-builder/video";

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

describe("Pro Group 2: hero visuals SSR & video URL validation", () => {
  it("renders ModuleCardDeck, OrbitCardRing, ScrollExpandFrame, WorkshopTicketPass, AsciiMonogramAccent", () => {
    const deck = renderToString(createElement(ModuleCardDeck));
    assert.ok(deck.includes("Market Structure"));
    assert.ok(!deck.includes("undefined"));

    const ring = renderToString(createElement(OrbitCardRing));
    assert.ok(ring.includes("Clean Chart Framework"));
    assert.ok(!ring.includes("undefined"));

    const expand = renderToString(
      createElement(ScrollExpandFrame, {
        title: "Watch Session Preview",
        mentorName: "Test Mentor",
        videoUrl: "https://youtu.be/dQw4w9WgXcQ",
      })
    );
    assert.ok(expand.includes("Watch 60-sec intro"));
    assert.ok(!expand.includes("undefined"));

    const ticket = renderToString(
      createElement(WorkshopTicketPass, { brandName: "Test Academy", mentorName: "Test Mentor" })
    );
    assert.ok(ticket.includes("ADMIT ONE"));
    assert.ok(!ticket.includes("undefined"));

    const ascii = renderToString(createElement(AsciiMonogramAccent, { label: "TEST" }));
    assert.ok(ascii.includes("TEST"));
    assert.ok(!ascii.includes("undefined"));
  });

  it("allows only YouTube, Vimeo, and Cloudinary video URLs", () => {
    assert.equal(parseIntroVideoUrl("https://youtu.be/dQw4w9WgXcQ")?.kind, "youtube");
    assert.equal(parseIntroVideoUrl("https://vimeo.com/123456789")?.kind, "vimeo");
    assert.equal(parseIntroVideoUrl("https://res.cloudinary.com/demo/video/upload/sample.mp4")?.kind, "cloudinary");
    assert.equal(isValidIntroVideoUrl("https://evil.example.com/payload.mp4"), false);
    assert.equal(isValidIntroVideoUrl("javascript:alert(1)"), false);
    assert.equal(isValidIntroVideoUrl(""), true);
  });
});

describe("Pro Group 3: proof and trust widgets SSR (zero fake counts)", () => {
  it("renders TestimonialReactions, HelpfulToggle, DeliverablesStack without invented numbers", () => {
    const rxn = renderToString(createElement(TestimonialReactions));
    assert.ok(rxn.includes("React"));
    const rxnText = rxn.replace(/<[^>]+>/g, "");
    assert.ok(!/\d+/.test(rxnText), "TestimonialReactions must not render fake counts");

    const helpful = renderToString(createElement(HelpfulToggle));
    assert.ok(helpful.includes("Helpful"));
    assert.ok(!/\b1,?300\b/.test(helpful), "HelpfulToggle must not show fake counts");

    const stack = renderToString(createElement(DeliverablesStack));
    assert.ok(stack.includes("INCLUDED FREE"));
    assert.ok(stack.includes("Live Masterclass Seat"));
    assert.ok(!stack.includes("undefined"));
  });
});

describe("Pro Group 4: learning widgets & ambient SSR", () => {
  it("renders all 8 learning & ambient widgets cleanly without undefined", () => {
    const components = [
      createElement(SyllabusCoverageMeter),
      createElement(SkillMixChart),
      createElement(CourseCompareSwap),
      createElement(OutcomeChecklistDeck),
      createElement(DisciplineCurveCard),
      createElement(CurvedOutcomeMarquee),
      createElement(KeywordCascade),
      createElement(ScrollRulerProgress),
    ];
    for (const el of components) {
      const html = renderToString(el);
      assert.ok(html.length > 40);
      assert.ok(!html.includes("undefined"), `leaked undefined in ${html.slice(0, 100)}`);
    }
  });
});
