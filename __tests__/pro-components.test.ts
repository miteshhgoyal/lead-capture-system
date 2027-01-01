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
import { NavbarPro6, NavbarPro7, NavbarPro8, NavbarPro9, NavbarPro10, NavbarPro11 } from "../components/landing/pro/sections/navbar-creative";
import { NavbarPro1, NavbarPro2 } from "../components/landing/pro/sections/navbar-pro";
import { HeroPro1, HeroPro2, HeroPro3, HeroPro4, HeroPro5, HeroPro6, HeroPro7, HeroPro8, HeroPro9 } from "../components/landing/pro/sections/hero-pro";
import { FeaturesPro1, FeaturesPro2, FeaturesPro3, FeaturesPro4, FeaturesPro5, FeaturesPro6 } from "../components/landing/pro/sections/features-pro";
import { StepsPro1, StepsPro2, StepsPro3, StepsPro4, StepsPro5 } from "../components/landing/pro/sections/steps-pro";
import { MentorPro1, MentorPro2, MentorPro3, MentorPro4 } from "../components/landing/pro/sections/mentor-pro";
import { StatsPro1, StatsPro2, StatsPro3, StatsPro4 } from "../components/landing/pro/sections/stats-pro";
import { TestimonialsPro1, TestimonialsPro2, TestimonialsPro3, TestimonialsPro4, TestimonialsPro5 } from "../components/landing/pro/sections/testimonials-pro";
import { OfferPro1, OfferPro2, OfferPro3, OfferPro4, OfferPro5 } from "../components/landing/pro/sections/offer-pro";
import { FaqPro1, FaqPro2, FaqPro3, FaqPro4, FaqPro5 } from "../components/landing/pro/sections/faq-pro";
import { CtaPro1, CtaPro2, CtaPro3, CtaPro4 } from "../components/landing/pro/sections/cta-pro";
import { FooterPro1, FooterPro2, FooterPro3 } from "../components/landing/pro/sections/footer-pro";
import { NavbarPro3, NavbarPro4, NavbarPro5, TestimonialsPro6, TestimonialsPro7, TestimonialsPro8, TestimonialsPro9, OfferPro6, OfferPro7, OfferPro8, OfferPro9, FaqPro6, FaqPro7, FaqPro8, CtaPro5, CtaPro6, CtaPro7, CtaPro8, FooterPro4, FooterPro5, FooterPro6 } from "../components/landing/pro/sections/close-pro-plus";
import { HeroPro10, HeroPro11, HeroPro12, HeroPro13, HeroPro14, HeroPro15, HeroPro16 } from "../components/landing/pro/sections/hero-pro-plus";
import { FeaturesPro7, FeaturesPro8, FeaturesPro9, FeaturesPro10, FeaturesPro11, FeaturesPro12, StepsPro6, StepsPro7, StepsPro8, StepsPro9, StepsPro10, MentorPro5, MentorPro6, MentorPro7, MentorPro8, StatsPro5, StatsPro6, StatsPro7, StatsPro8 } from "../components/landing/pro/sections/body-pro-plus";
import { TopicsPro1, TopicsPro2, TopicsPro3, TopicsPro4, AudiencePro1, AudiencePro2, AudiencePro3, AudiencePro4, OutcomesPro1, OutcomesPro2, OutcomesPro3, OutcomesPro4, OutcomesPro5, ComparePro1, ComparePro2, ComparePro3, ComparePro4, AgendaPro1, AgendaPro2, AgendaPro3, AgendaPro4, AgendaPro5 } from "../components/landing/pro/sections/extras-pro";
import { HeroPro17, HeroPro18, HeroPro19, HeroPro20, HeroPro21, HeroPro22, HeroPro23, HeroPro24, HeroPro25 } from "../components/landing/pro/sections/hero-interactive";
import { FeaturesPro13, FeaturesPro14, FeaturesPro15, StepsPro11, StepsPro12, MentorPro9, StatsPro9, TestimonialsPro10, OfferPro10 } from "../components/landing/pro/sections/body-interactive";
import { FaqPro9, CtaPro9, CtaPro10, TopicsPro5, AudiencePro5, OutcomesPro6, ComparePro5, AgendaPro6, NavbarPro12, NavbarPro13, FooterPro7, FooterPro8 } from "../components/landing/pro/sections/close-interactive";
import { buildExtraContent } from "../lib/page-builder/extra-pools";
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

describe("Pro Group 5: every pro section variant & ProLeadForm SSR", () => {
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
    assert.ok(html.includes("Join The Room, Free"));
    assert.ok(html.includes("Your Name"));
    assert.ok(html.includes("WhatsApp Number"));
    assert.ok(html.includes("Email Address"));
    assert.ok(html.includes("Capital Range"));
    assert.ok(html.includes("Age"));
    assert.ok(html.includes("Profession"));
    assert.ok(html.includes("Country"));
    assert.ok(html.includes("Join The Room Free"));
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
    ["hero_pro8", HeroPro8, CONTENT_POOLS.hero[0].content],
    ["hero_pro9", HeroPro9, CONTENT_POOLS.hero[0].content],
    ["features_pro1", FeaturesPro1, CONTENT_POOLS.features[0].content],
    ["features_pro2", FeaturesPro2, CONTENT_POOLS.features[0].content],
    ["features_pro3", FeaturesPro3, CONTENT_POOLS.features[0].content],
    ["features_pro4", FeaturesPro4, CONTENT_POOLS.features[0].content],
    ["features_pro5", FeaturesPro5, CONTENT_POOLS.features[0].content],
    ["features_pro6", FeaturesPro6, CONTENT_POOLS.features[0].content],
    ["steps_pro1", StepsPro1, CONTENT_POOLS.steps[0].content],
    ["hero_pro17", HeroPro17, CONTENT_POOLS.hero[0].content],
    ["hero_pro18", HeroPro18, CONTENT_POOLS.hero[0].content],
    ["hero_pro19", HeroPro19, CONTENT_POOLS.hero[0].content],
    ["hero_pro20", HeroPro20, CONTENT_POOLS.hero[0].content],
    ["hero_pro21", HeroPro21, CONTENT_POOLS.hero[0].content],
    ["hero_pro22", HeroPro22, CONTENT_POOLS.hero[0].content],
    ["hero_pro23", HeroPro23, CONTENT_POOLS.hero[0].content],
    ["hero_pro24", HeroPro24, CONTENT_POOLS.hero[0].content],
    ["hero_pro25", HeroPro25, CONTENT_POOLS.hero[0].content],
    ["features_pro13", FeaturesPro13, CONTENT_POOLS.features[0].content],
    ["features_pro14", FeaturesPro14, CONTENT_POOLS.features[0].content],
    ["features_pro15", FeaturesPro15, CONTENT_POOLS.features[0].content],
    ["steps_pro11", StepsPro11, CONTENT_POOLS.steps[0].content],
    ["steps_pro12", StepsPro12, CONTENT_POOLS.steps[0].content],
    ["mentor_pro9", MentorPro9, CONTENT_POOLS.mentor[0].content],
    ["stats_pro9", StatsPro9, CONTENT_POOLS.stats[0].content],
    ["testimonials_pro10", TestimonialsPro10, CONTENT_POOLS.testimonials[0].content],
    ["offer_pro10", OfferPro10, CONTENT_POOLS.offer[0].content],
    ["faq_pro9", FaqPro9, CONTENT_POOLS.faq[0].content],
    ["cta_pro9", CtaPro9, CONTENT_POOLS.cta[0].content],
    ["cta_pro10", CtaPro10, CONTENT_POOLS.cta[0].content],
    ["topics_pro5", TopicsPro5, buildExtraContent("webinar", "trading").topics],
    ["audience_pro5", AudiencePro5, buildExtraContent("webinar", "trading").audience],
    ["outcomes_pro6", OutcomesPro6, buildExtraContent("webinar", "trading").outcomes],
    ["compare_pro5", ComparePro5, buildExtraContent("webinar", "trading").compare],
    ["agenda_pro6", AgendaPro6, buildExtraContent("webinar", "trading").agenda],
    ["navbar_pro12", NavbarPro12, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro13", NavbarPro13, CONTENT_POOLS.navbar[0].content],
    ["footer_pro7", FooterPro7, CONTENT_POOLS.footer[0].content],
    ["footer_pro8", FooterPro8, CONTENT_POOLS.footer[0].content],
    ["steps_pro2", StepsPro2, CONTENT_POOLS.steps[0].content],
    ["steps_pro3", StepsPro3, CONTENT_POOLS.steps[0].content],
    ["steps_pro4", StepsPro4, CONTENT_POOLS.steps[0].content],
    ["steps_pro5", StepsPro5, CONTENT_POOLS.steps[0].content],
    ["mentor_pro1", MentorPro1, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro2", MentorPro2, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro3", MentorPro3, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro4", MentorPro4, CONTENT_POOLS.mentor[0].content],
    ["stats_pro1", StatsPro1, CONTENT_POOLS.stats[0].content],
    ["stats_pro2", StatsPro2, CONTENT_POOLS.stats[0].content],
    ["stats_pro3", StatsPro3, CONTENT_POOLS.stats[0].content],
    ["stats_pro4", StatsPro4, CONTENT_POOLS.stats[0].content],
    ["testimonials_pro1", TestimonialsPro1, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro2", TestimonialsPro2, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro3", TestimonialsPro3, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro4", TestimonialsPro4, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro5", TestimonialsPro5, CONTENT_POOLS.testimonials[0].content],
    ["navbar_pro3", NavbarPro3, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro4", NavbarPro4, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro5", NavbarPro5, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro6", NavbarPro6, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro7", NavbarPro7, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro8", NavbarPro8, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro9", NavbarPro9, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro10", NavbarPro10, CONTENT_POOLS.navbar[0].content],
    ["navbar_pro11", NavbarPro11, CONTENT_POOLS.navbar[0].content],
    ["hero_pro10", HeroPro10, CONTENT_POOLS.hero[0].content],
    ["hero_pro11", HeroPro11, CONTENT_POOLS.hero[0].content],
    ["hero_pro12", HeroPro12, CONTENT_POOLS.hero[0].content],
    ["hero_pro13", HeroPro13, CONTENT_POOLS.hero[0].content],
    ["hero_pro14", HeroPro14, CONTENT_POOLS.hero[0].content],
    ["hero_pro15", HeroPro15, CONTENT_POOLS.hero[0].content],
    ["hero_pro16", HeroPro16, CONTENT_POOLS.hero[0].content],
    ["features_pro7", FeaturesPro7, CONTENT_POOLS.features[0].content],
    ["features_pro8", FeaturesPro8, CONTENT_POOLS.features[0].content],
    ["features_pro9", FeaturesPro9, CONTENT_POOLS.features[0].content],
    ["features_pro10", FeaturesPro10, CONTENT_POOLS.features[0].content],
    ["features_pro11", FeaturesPro11, CONTENT_POOLS.features[0].content],
    ["features_pro12", FeaturesPro12, CONTENT_POOLS.features[0].content],
    ["steps_pro6", StepsPro6, CONTENT_POOLS.steps[0].content],
    ["steps_pro7", StepsPro7, CONTENT_POOLS.steps[0].content],
    ["steps_pro8", StepsPro8, CONTENT_POOLS.steps[0].content],
    ["steps_pro9", StepsPro9, CONTENT_POOLS.steps[0].content],
    ["steps_pro10", StepsPro10, CONTENT_POOLS.steps[0].content],
    ["mentor_pro5", MentorPro5, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro6", MentorPro6, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro7", MentorPro7, CONTENT_POOLS.mentor[0].content],
    ["mentor_pro8", MentorPro8, CONTENT_POOLS.mentor[0].content],
    ["stats_pro5", StatsPro5, CONTENT_POOLS.stats[0].content],
    ["stats_pro6", StatsPro6, CONTENT_POOLS.stats[0].content],
    ["stats_pro7", StatsPro7, CONTENT_POOLS.stats[0].content],
    ["stats_pro8", StatsPro8, CONTENT_POOLS.stats[0].content],
    ["testimonials_pro6", TestimonialsPro6, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro7", TestimonialsPro7, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro8", TestimonialsPro8, CONTENT_POOLS.testimonials[0].content],
    ["testimonials_pro9", TestimonialsPro9, CONTENT_POOLS.testimonials[0].content],
    ["offer_pro6", OfferPro6, CONTENT_POOLS.offer[0].content],
    ["offer_pro7", OfferPro7, CONTENT_POOLS.offer[0].content],
    ["offer_pro8", OfferPro8, CONTENT_POOLS.offer[0].content],
    ["offer_pro9", OfferPro9, CONTENT_POOLS.offer[0].content],
    ["faq_pro6", FaqPro6, CONTENT_POOLS.faq[0].content],
    ["faq_pro7", FaqPro7, CONTENT_POOLS.faq[0].content],
    ["faq_pro8", FaqPro8, CONTENT_POOLS.faq[0].content],
    ["cta_pro5", CtaPro5, CONTENT_POOLS.cta[0].content],
    ["cta_pro6", CtaPro6, CONTENT_POOLS.cta[0].content],
    ["cta_pro7", CtaPro7, CONTENT_POOLS.cta[0].content],
    ["cta_pro8", CtaPro8, CONTENT_POOLS.cta[0].content],
    ["footer_pro4", FooterPro4, CONTENT_POOLS.footer[0].content],
    ["footer_pro5", FooterPro5, CONTENT_POOLS.footer[0].content],
    ["footer_pro6", FooterPro6, CONTENT_POOLS.footer[0].content],
    ["topics_pro1", TopicsPro1, buildExtraContent("webinar", "trading").topics],
    ["topics_pro2", TopicsPro2, buildExtraContent("webinar", "trading").topics],
    ["topics_pro3", TopicsPro3, buildExtraContent("webinar", "trading").topics],
    ["topics_pro4", TopicsPro4, buildExtraContent("webinar", "trading").topics],
    ["audience_pro1", AudiencePro1, buildExtraContent("webinar", "trading").audience],
    ["audience_pro2", AudiencePro2, buildExtraContent("webinar", "trading").audience],
    ["audience_pro3", AudiencePro3, buildExtraContent("webinar", "trading").audience],
    ["audience_pro4", AudiencePro4, buildExtraContent("webinar", "trading").audience],
    ["outcomes_pro1", OutcomesPro1, buildExtraContent("webinar", "trading").outcomes],
    ["outcomes_pro2", OutcomesPro2, buildExtraContent("webinar", "trading").outcomes],
    ["outcomes_pro3", OutcomesPro3, buildExtraContent("webinar", "trading").outcomes],
    ["outcomes_pro4", OutcomesPro4, buildExtraContent("webinar", "trading").outcomes],
    ["outcomes_pro5", OutcomesPro5, buildExtraContent("webinar", "trading").outcomes],
    ["compare_pro1", ComparePro1, buildExtraContent("webinar", "trading").compare],
    ["compare_pro2", ComparePro2, buildExtraContent("webinar", "trading").compare],
    ["compare_pro3", ComparePro3, buildExtraContent("webinar", "trading").compare],
    ["compare_pro4", ComparePro4, buildExtraContent("webinar", "trading").compare],
    ["agenda_pro1", AgendaPro1, buildExtraContent("webinar", "trading").agenda],
    ["agenda_pro2", AgendaPro2, buildExtraContent("webinar", "trading").agenda],
    ["agenda_pro3", AgendaPro3, buildExtraContent("webinar", "trading").agenda],
    ["agenda_pro4", AgendaPro4, buildExtraContent("webinar", "trading").agenda],
    ["agenda_pro5", AgendaPro5, buildExtraContent("webinar", "trading").agenda],
    ["offer_pro1", OfferPro1, CONTENT_POOLS.offer[0].content],
    ["offer_pro2", OfferPro2, CONTENT_POOLS.offer[0].content],
    ["offer_pro3", OfferPro3, CONTENT_POOLS.offer[0].content],
    ["offer_pro4", OfferPro4, CONTENT_POOLS.offer[0].content],
    ["offer_pro5", OfferPro5, CONTENT_POOLS.offer[0].content],
    ["faq_pro1", FaqPro1, CONTENT_POOLS.faq[0].content],
    ["faq_pro2", FaqPro2, CONTENT_POOLS.faq[0].content],
    ["faq_pro3", FaqPro3, CONTENT_POOLS.faq[0].content],
    ["faq_pro4", FaqPro4, CONTENT_POOLS.faq[0].content],
    ["faq_pro5", FaqPro5, CONTENT_POOLS.faq[0].content],
    ["cta_pro1", CtaPro1, CONTENT_POOLS.cta[0].content],
    ["cta_pro2", CtaPro2, CONTENT_POOLS.cta[0].content],
    ["cta_pro3", CtaPro3, CONTENT_POOLS.cta[0].content],
    ["cta_pro4", CtaPro4, CONTENT_POOLS.cta[0].content],
    ["footer_pro1", FooterPro1, CONTENT_POOLS.footer[0].content],
    ["footer_pro2", FooterPro2, CONTENT_POOLS.footer[0].content],
    ["footer_pro3", FooterPro3, CONTENT_POOLS.footer[0].content],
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
