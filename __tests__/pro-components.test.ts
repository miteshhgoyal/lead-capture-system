import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { HeroHeadline } from "../components/landing/pro/headlines/HeroHeadline";
import { ModuleCardDeck } from "../components/landing/pro/visuals/ModuleCardDeck";
import { OrbitCardRing } from "../components/landing/pro/visuals/OrbitCardRing";
import { ScrollExpandFrame } from "../components/landing/pro/visuals/ScrollExpandFrame";
import { SessionFlowCanvas } from "../components/landing/pro/visuals/SessionFlowCanvas";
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
import { ElasticTopicPills } from "../components/landing/pro/widgets/ElasticTopicPills";
import { FlashcardReviewDeck } from "../components/landing/pro/widgets/FlashcardReviewDeck";
import { BeforeAfterFrameworkReveal } from "../components/landing/pro/widgets/BeforeAfterFrameworkReveal";
import { SessionAgendaTimeline } from "../components/landing/pro/widgets/SessionAgendaTimeline";
import { MentorStickerBoard } from "../components/landing/pro/proof/MentorStickerBoard";
import { WorkflowToolsMarquee } from "../components/landing/pro/widgets/WorkflowToolsMarquee";
import { ProLeadForm } from "../components/landing/ProLeadForm";
import { AnimationProvider } from "../components/landing/motion";
import { CONTENT_POOLS } from "../lib/page-builder/pools";
import type { PageContext } from "../components/landing/sections/types";
import { NavbarPro1, NavbarPro2 } from "../components/landing/pro/sections/navbar-pro";
import { HeroPro1, HeroPro2, HeroPro3, HeroPro4, HeroPro5, HeroPro6, HeroPro7 } from "../components/landing/pro/sections/hero-pro";
import { FeaturesPro1, FeaturesPro2, FeaturesPro3, FeaturesPro4 } from "../components/landing/pro/sections/features-pro";
import { StepsPro1, StepsPro2, StepsPro3, StepsPro4 } from "../components/landing/pro/sections/steps-pro";
import { MentorPro1, MentorPro2, MentorPro3 } from "../components/landing/pro/sections/mentor-pro";
import { StatsPro1, StatsPro2, StatsPro3 } from "../components/landing/pro/sections/stats-pro";
import { TestimonialsPro1, TestimonialsPro2, TestimonialsPro3, TestimonialsPro4 } from "../components/landing/pro/sections/testimonials-pro";
import { OfferPro1, OfferPro2, OfferPro3, OfferPro4 } from "../components/landing/pro/sections/offer-pro";
import { FaqPro1, FaqPro2, FaqPro3, FaqPro4 } from "../components/landing/pro/sections/faq-pro";
import { CtaPro1, CtaPro2, CtaPro3 } from "../components/landing/pro/sections/cta-pro";
import { FooterPro1, FooterPro2 } from "../components/landing/pro/sections/footer-pro";
import { isValidIntroVideoUrl, parseIntroVideoUrl } from "../lib/page-builder/video";

const HEADLINE_TREATMENTS = [
  "headline_none",
  "headline_editorial",
  "headline_rotating",
  "headline_proximity",
  "headline_blueprint",
  "headline_seal",
  "headline_warp",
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
    assert.ok(deck.includes("Deterministic Build"));
    assert.ok(!deck.includes("undefined"));

    const ring = renderToString(createElement(OrbitCardRing));
    assert.ok(ring.includes("Zero Runtime Overhead"));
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
      createElement(WorkshopTicketPass, { brandName: "Test Studio", mentorName: "Test Lead" })
    );
    assert.ok(ticket.includes("ACCESS PASS"));
    assert.ok(!ticket.includes("undefined"));

    const ascii = renderToString(createElement(AsciiMonogramAccent, { label: "TESTBRAND" }));
    assert.ok(ascii.includes("TESTBRAND"), "ASCII monogram should preserve full short brand name without 4-char truncation");
    assert.ok(!ascii.includes("undefined"));

    const flow = renderToString(createElement(SessionFlowCanvas, { brandName: "Test Studio" }));
    assert.ok(flow.includes("Test Studio"));
    assert.ok(flow.includes("Ingest Brief"));
    assert.ok(!flow.includes("undefined"));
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
    assert.ok(stack.includes("INCLUDED IN SCOPE"));
    assert.ok(stack.includes("Core Runtime Package"));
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
      createElement(ElasticTopicPills),
      createElement(FlashcardReviewDeck),
      createElement(BeforeAfterFrameworkReveal),
      createElement(SessionAgendaTimeline),
      createElement(MentorStickerBoard),
      createElement(WorkflowToolsMarquee),
    ];
    for (const el of components) {
      const html = renderToString(el);
      assert.ok(html.length > 40);
      assert.ok(!html.includes("undefined"), `leaked undefined in ${html.slice(0, 100)}`);
    }
  });
});

describe("Pro Group 5: all 23 pro section variants & ProLeadForm SSR", () => {
  const ctx: PageContext = {
    brandName: "Test Academy",
    logoUrl: "",
    mentorName: "Arjun Mehta",
    mentorBio: "Mentoring structured price action.",
    telegramLink: "https://t.me/test",
    whatsappLink: "",
    partnerSlug: "arjun",
    trustLine: "100% Free Live Session",
    disclaimer: "Educational purposes only.",
    faqs: [{ q: "Is it free?", a: "Yes, completely free." }],
    testimonials: [{ name: "Riya Verma", role: "Bengaluru", quote: "Very clear framework." }],
    navLinks: [{ id: "learn", label: "Curriculum" }],
    preview: true,
    styleId: "editorial-journal",
    headlineTreatment: "headline_editorial",
    introVideoUrl: "https://youtu.be/dQw4w9WgXcQ",
    socialLinks: { youtube: "https://youtube.com/@test" },
  };

  it("renders ProLeadForm cleanly on SSR as a single-step form", () => {
    const html = renderToString(createElement(ProLeadForm, { partnerSlug: "arjun" }));
    assert.ok(html.includes("Reserve Your Free Seat"));
    assert.ok(html.includes("Your Name"));
    assert.ok(html.includes("WhatsApp Number"));
    assert.ok(html.includes("Email Address"));
    assert.ok(html.includes("Capital Range"));
    assert.ok(html.includes("Age"));
    assert.ok(html.includes("Profession"));
    assert.ok(html.includes("Country"));
    assert.ok(html.includes("Get Free Pass"));
    assert.ok(!html.includes("STEP 1 OF 2"));
    assert.ok(!html.includes("Continue"));
    assert.ok(!html.includes("undefined"));
  });

  const sections = [
    ["navbar_pro1", NavbarPro1, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro2", NavbarPro2, CONTENT_POOLS.navbar[0].content],
    ["hero_pro1", HeroPro1, CONTENT_POOLS.hero[0].content],
    ["hero_pro2", HeroPro2, CONTENT_POOLS.hero[0].content],
    ["hero_pro3", HeroPro3, CONTENT_POOLS.hero[0].content],
    ["hero_pro4", HeroPro4, CONTENT_POOLS.hero[0].content],
    ["hero_pro5", HeroPro5, CONTENT_POOLS.hero[0].content],
    ["hero_pro6", HeroPro6, CONTENT_POOLS.hero[0].content],
    ["hero_pro7", HeroPro7, CONTENT_POOLS.hero[0].content],
    ["features_pro1", FeaturesPro1, CONTENT_POOLS.features[0].content],
    ["features_pro2", FeaturesPro2, CONTENT_POOLS.features[0].content],
    ["features_pro3", FeaturesPro3, CONTENT_POOLS.features[0].content],
    ["features_pro4", FeaturesPro4, CONTENT_POOLS.features[0].content],
    ["steps_pro1", StepsPro1, CONTENT_POOLS.steps[0].content],
    ["steps_pro2", StepsPro2, CONTENT_POOLS.steps[0].content],
    ["steps_pro3", StepsPro3, CONTENT_POOLS.steps[0].content],
    ["steps_pro4", StepsPro4, CONTENT_POOLS.steps[0].content],
    ["mentor_pro1", MentorPro1, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro2", MentorPro2, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro3", MentorPro3, CONTENT_POOLS.mentor[0].content],
    ["stats_pro1", StatsPro1, CONTENT_POOLS.stats[0].content],
    ["stats_pro2", StatsPro2, CONTENT_POOLS.stats[0].content],
    ["stats_pro3", StatsPro3, CONTENT_POOLS.stats[0].content],
    ["testimonials_pro1", TestimonialsPro1, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro2", TestimonialsPro2, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro3", TestimonialsPro3, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro4", TestimonialsPro4, CONTENT_POOLS.testimonials[0].content],
    ["offer_pro1", OfferPro1, CONTENT_POOLS.offer[0].content],
    ["offer_pro2", OfferPro2, CONTENT_POOLS.offer[0].content],
    ["offer_pro3", OfferPro3, CONTENT_POOLS.offer[0].content],
    ["offer_pro4", OfferPro4, CONTENT_POOLS.offer[0].content],
    ["faq_pro1", FaqPro1, CONTENT_POOLS.faq[0].content],
    ["faq_pro2", FaqPro2, CONTENT_POOLS.faq[0].content],
    ["faq_pro3", FaqPro3, CONTENT_POOLS.faq[0].content],
    ["faq_pro4", FaqPro4, CONTENT_POOLS.faq[0].content],
    ["cta_pro1", CtaPro1, CONTENT_POOLS.cta[0].content],
    ["cta_pro2", CtaPro2, CONTENT_POOLS.cta[0].content],
    ["cta_pro3", CtaPro3, CONTENT_POOLS.cta[0].content],
    ["footer_pro1", FooterPro1, CONTENT_POOLS.footer[0].content],
    ["footer_pro2", FooterPro2, CONTENT_POOLS.footer[0].content],
  ] as const;

  for (const [id, Cmp, content] of sections) {
    it(`renders ${id} cleanly without undefined`, () => {
      const html = renderToString(
        createElement(
          AnimationProvider,
          { style: "soft-fade" } as Parameters<typeof AnimationProvider>[0],
          createElement(Cmp as React.ComponentType<{ content: unknown; ctx: PageContext }>, { content, ctx })
        )
      );
      assert.ok(html.length > 60, `${id} rendered too short`);
      assert.ok(!html.includes("undefined"), `${id} leaked undefined`);
    });
  }
});
