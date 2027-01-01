"use client";

import { createElement } from "react";
import dynamic from "next/dynamic";
import type { SectionContentMap, CoreSectionKey,
  SectionKey } from "@/lib/page-builder/types";
import { Hero1, Hero2, Hero3, Hero4 } from "./sections/hero";
import { Navbar1, Navbar2, Navbar3 } from "./sections/navbar";
import { findImageHero } from "@/lib/page-builder/image-heroes";
import type { PageContext, SectionComponent } from "./sections/types";

/** Reserves space while a below-the-fold chunk loads so nothing jumps. */
function SectionSkeleton() {
  return <div aria-hidden className="min-h-[420px]" />;
}
const loading = () => <SectionSkeleton />;

/**
 * Every layout variant of every section, keyed by the ids stored in `layoutConfig`.
 * The first navbar and hero designs are bundled eagerly (above the fold); everything else is code-split.
 * Variants 1..N of the original set live in `sections/<name>.tsx`; later additions live in
 * `sections/<name>-more.tsx` so a page only downloads the file holding the variants it uses.
 * All variants of a section share one props type, so they are interchangeable.
 */
export const SECTION_VARIANTS: { [K in CoreSectionKey]: Record<string, SectionComponent<K>> } = {
  navbar: {
    navbar_1: Navbar1,
    navbar_2: Navbar2,
    navbar_3: Navbar3,
    navbar_4: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar4), { loading }),
    navbar_5: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar5), { loading }),
    navbar_6: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar6), { loading }),
    navbar_7: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar7), { loading }),
    navbar_8: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar8), { loading }),
    navbar_9: dynamic(() => import("./sections/navbar-more").then((m) => m.Navbar9), { loading }),
  },
  hero: {
    hero_1: Hero1,
    hero_2: Hero2,
    hero_3: Hero3,
    hero_4: Hero4,
    hero_5: dynamic(() => import("./sections/hero-more").then((m) => m.Hero5), { loading }),
    hero_6: dynamic(() => import("./sections/hero-more").then((m) => m.Hero6), { loading }),
    hero_7: dynamic(() => import("./sections/hero-more").then((m) => m.Hero7), { loading }),
    hero_8: dynamic(() => import("./sections/hero-more").then((m) => m.Hero8), { loading }),
    hero_9: dynamic(() => import("./sections/hero-more").then((m) => m.Hero9), { loading }),
    hero_10: dynamic(() => import("./sections/hero-more").then((m) => m.Hero10), { loading }),
    hero_11: dynamic(() => import("./sections/hero-more").then((m) => m.Hero11), { loading }),
    hero_12: dynamic(() => import("./sections/hero-more").then((m) => m.Hero12), { loading }),
  },
  features: {
    features_1: dynamic(() => import("./sections/features").then((m) => m.Features1), { loading }),
    features_2: dynamic(() => import("./sections/features").then((m) => m.Features2), { loading }),
    features_3: dynamic(() => import("./sections/features").then((m) => m.Features3), { loading }),
    features_4: dynamic(() => import("./sections/features").then((m) => m.Features4), { loading }),
    features_5: dynamic(() => import("./sections/features-more").then((m) => m.Features5), { loading }),
    features_6: dynamic(() => import("./sections/features-more").then((m) => m.Features6), { loading }),
    features_7: dynamic(() => import("./sections/features-more").then((m) => m.Features7), { loading }),
    features_8: dynamic(() => import("./sections/features-more").then((m) => m.Features8), { loading }),
    features_9: dynamic(() => import("./sections/features-more").then((m) => m.Features9), { loading }),
    features_10: dynamic(() => import("./sections/features-more").then((m) => m.Features10), { loading }),
    features_11: dynamic(() => import("./sections/features-more").then((m) => m.Features11), { loading }),
    features_12: dynamic(() => import("./sections/features-more").then((m) => m.Features12), { loading }),
  },
  steps: {
    steps_1: dynamic(() => import("./sections/steps").then((m) => m.Steps1), { loading }),
    steps_2: dynamic(() => import("./sections/steps").then((m) => m.Steps2), { loading }),
    steps_3: dynamic(() => import("./sections/steps").then((m) => m.Steps3), { loading }),
    steps_4: dynamic(() => import("./sections/steps-more").then((m) => m.Steps4), { loading }),
    steps_5: dynamic(() => import("./sections/steps-more").then((m) => m.Steps5), { loading }),
    steps_6: dynamic(() => import("./sections/steps-more").then((m) => m.Steps6), { loading }),
    steps_7: dynamic(() => import("./sections/steps-more").then((m) => m.Steps7), { loading }),
    steps_8: dynamic(() => import("./sections/steps-more").then((m) => m.Steps8), { loading }),
    steps_9: dynamic(() => import("./sections/steps-more").then((m) => m.Steps9), { loading }),
  },
  mentor: {
    mentor_1: dynamic(() => import("./sections/mentor").then((m) => m.Mentor1), { loading }),
    mentor_2: dynamic(() => import("./sections/mentor").then((m) => m.Mentor2), { loading }),
    mentor_3: dynamic(() => import("./sections/mentor").then((m) => m.Mentor3), { loading }),
    mentor_4: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor4), { loading }),
    mentor_5: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor5), { loading }),
    mentor_6: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor6), { loading }),
    mentor_7: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor7), { loading }),
    mentor_8: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor8), { loading }),
    mentor_9: dynamic(() => import("./sections/mentor-more").then((m) => m.Mentor9), { loading }),
  },
  stats: {
    stats_1: dynamic(() => import("./sections/stats").then((m) => m.Stats1), { loading }),
    stats_2: dynamic(() => import("./sections/stats").then((m) => m.Stats2), { loading }),
    stats_3: dynamic(() => import("./sections/stats").then((m) => m.Stats3), { loading }),
    stats_4: dynamic(() => import("./sections/stats-more").then((m) => m.Stats4), { loading }),
    stats_5: dynamic(() => import("./sections/stats-more").then((m) => m.Stats5), { loading }),
    stats_6: dynamic(() => import("./sections/stats-more").then((m) => m.Stats6), { loading }),
    stats_7: dynamic(() => import("./sections/stats-more").then((m) => m.Stats7), { loading }),
    stats_8: dynamic(() => import("./sections/stats-more").then((m) => m.Stats8), { loading }),
    stats_9: dynamic(() => import("./sections/stats-more").then((m) => m.Stats9), { loading }),
  },
  testimonials: {
    testimonials_1: dynamic(() => import("./sections/testimonials").then((m) => m.Testimonials1), { loading }),
    testimonials_2: dynamic(() => import("./sections/testimonials").then((m) => m.Testimonials2), { loading }),
    testimonials_3: dynamic(() => import("./sections/testimonials").then((m) => m.Testimonials3), { loading }),
    testimonials_4: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials4), { loading }),
    testimonials_5: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials5), { loading }),
    testimonials_6: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials6), { loading }),
    testimonials_7: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials7), { loading }),
    testimonials_8: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials8), { loading }),
    testimonials_9: dynamic(() => import("./sections/testimonials-more").then((m) => m.Testimonials9), { loading }),
  },
  offer: {
    offer_1: dynamic(() => import("./sections/offer").then((m) => m.Offer1), { loading }),
    offer_2: dynamic(() => import("./sections/offer").then((m) => m.Offer2), { loading }),
    offer_3: dynamic(() => import("./sections/offer").then((m) => m.Offer3), { loading }),
    offer_4: dynamic(() => import("./sections/offer-more").then((m) => m.Offer4), { loading }),
    offer_5: dynamic(() => import("./sections/offer-more").then((m) => m.Offer5), { loading }),
    offer_6: dynamic(() => import("./sections/offer-more").then((m) => m.Offer6), { loading }),
    offer_7: dynamic(() => import("./sections/offer-more").then((m) => m.Offer7), { loading }),
    offer_8: dynamic(() => import("./sections/offer-more").then((m) => m.Offer8), { loading }),
    offer_9: dynamic(() => import("./sections/offer-more").then((m) => m.Offer9), { loading }),
  },
  faq: {
    faq_1: dynamic(() => import("./sections/faq").then((m) => m.Faq1), { loading }),
    faq_2: dynamic(() => import("./sections/faq").then((m) => m.Faq2), { loading }),
    faq_3: dynamic(() => import("./sections/faq").then((m) => m.Faq3), { loading }),
    faq_4: dynamic(() => import("./sections/faq-more").then((m) => m.Faq4), { loading }),
    faq_5: dynamic(() => import("./sections/faq-more").then((m) => m.Faq5), { loading }),
    faq_6: dynamic(() => import("./sections/faq-more").then((m) => m.Faq6), { loading }),
    faq_7: dynamic(() => import("./sections/faq-more").then((m) => m.Faq7), { loading }),
    faq_8: dynamic(() => import("./sections/faq-more").then((m) => m.Faq8), { loading }),
    faq_9: dynamic(() => import("./sections/faq-more").then((m) => m.Faq9), { loading }),
  },
  cta: {
    cta_1: dynamic(() => import("./sections/cta").then((m) => m.Cta1), { loading }),
    cta_2: dynamic(() => import("./sections/cta").then((m) => m.Cta2), { loading }),
    cta_3: dynamic(() => import("./sections/cta").then((m) => m.Cta3), { loading }),
    cta_4: dynamic(() => import("./sections/cta-more").then((m) => m.Cta4), { loading }),
    cta_5: dynamic(() => import("./sections/cta-more").then((m) => m.Cta5), { loading }),
    cta_6: dynamic(() => import("./sections/cta-more").then((m) => m.Cta6), { loading }),
    cta_7: dynamic(() => import("./sections/cta-more").then((m) => m.Cta7), { loading }),
    cta_8: dynamic(() => import("./sections/cta-more").then((m) => m.Cta8), { loading }),
    cta_9: dynamic(() => import("./sections/cta-more").then((m) => m.Cta9), { loading }),
  },
  footer: {
    footer_1: dynamic(() => import("./sections/footer").then((m) => m.Footer1), { loading }),
    footer_2: dynamic(() => import("./sections/footer").then((m) => m.Footer2), { loading }),
    footer_3: dynamic(() => import("./sections/footer").then((m) => m.Footer3), { loading }),
    footer_4: dynamic(() => import("./sections/footer-more").then((m) => m.Footer4), { loading }),
    footer_5: dynamic(() => import("./sections/footer-more").then((m) => m.Footer5), { loading }),
    footer_6: dynamic(() => import("./sections/footer-more").then((m) => m.Footer6), { loading }),
    footer_7: dynamic(() => import("./sections/footer-more").then((m) => m.Footer7), { loading }),
    footer_8: dynamic(() => import("./sections/footer-more").then((m) => m.Footer8), { loading }),
    footer_9: dynamic(() => import("./sections/footer-more").then((m) => m.Footer9), { loading }),
  },
};

/** Pro section variants (loaded dynamically only when chosen by a pro page). */
export const PRO_SECTION_VARIANTS: { [K in SectionKey]: Record<string, SectionComponent<K>> } = {
  navbar: {
    navbar_pro1: dynamic(() => import("./pro/sections/navbar-pro").then((m) => m.NavbarPro1), { loading }),
    navbar_pro2: dynamic(() => import("./pro/sections/navbar-pro").then((m) => m.NavbarPro2), { loading }),
    navbar_pro3: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.NavbarPro3), { loading }),
    navbar_pro4: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.NavbarPro4), { loading }),
    navbar_pro5: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.NavbarPro5), { loading }),
    navbar_pro6: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro6), { loading }),
    navbar_pro7: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro7), { loading }),
    navbar_pro8: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro8), { loading }),
    navbar_pro9: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro9), { loading }),
    navbar_pro10: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro10), { loading }),
    navbar_pro11: dynamic(() => import("./pro/sections/navbar-creative").then((m) => m.NavbarPro11), { loading }),
    navbar_pro12: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.NavbarPro12), { loading }),
    navbar_pro13: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.NavbarPro13), { loading }),
  },
  hero: {
    hero_pro1: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro1), { loading }),
    hero_pro2: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro2), { loading }),
    hero_pro3: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro3), { loading }),
    hero_pro4: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro4), { loading }),
    hero_pro5: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro5), { loading }),
    hero_pro6: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro6), { loading }),
    hero_pro7: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro7), { loading }),
    hero_pro8: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro8), { loading }),
    hero_pro9: dynamic(() => import("./pro/sections/hero-pro").then((m) => m.HeroPro9), { loading }),
    hero_pro10: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro10), { loading }),
    hero_pro11: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro11), { loading }),
    hero_pro12: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro12), { loading }),
    hero_pro13: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro13), { loading }),
    hero_pro14: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro14), { loading }),
    hero_pro15: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro15), { loading }),
    hero_pro16: dynamic(() => import("./pro/sections/hero-pro-plus").then((m) => m.HeroPro16), { loading }),
    hero_pro17: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro17), { loading }),
    hero_pro18: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro18), { loading }),
    hero_pro19: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro19), { loading }),
    hero_pro20: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro20), { loading }),
    hero_pro21: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro21), { loading }),
    hero_pro22: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro22), { loading }),
    hero_pro23: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro23), { loading }),
    hero_pro24: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro24), { loading }),
    hero_pro25: dynamic(() => import("./pro/sections/hero-interactive").then((m) => m.HeroPro25), { loading }),
  },
  features: {
    features_pro1: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro1), { loading }),
    features_pro2: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro2), { loading }),
    features_pro3: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro3), { loading }),
    features_pro4: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro4), { loading }),
    features_pro5: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro5), { loading }),
    features_pro6: dynamic(() => import("./pro/sections/features-pro").then((m) => m.FeaturesPro6), { loading }),
    features_pro7: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro7), { loading }),
    features_pro8: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro8), { loading }),
    features_pro9: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro9), { loading }),
    features_pro10: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro10), { loading }),
    features_pro11: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro11), { loading }),
    features_pro12: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.FeaturesPro12), { loading }),
    features_pro13: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.FeaturesPro13), { loading }),
    features_pro14: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.FeaturesPro14), { loading }),
    features_pro15: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.FeaturesPro15), { loading }),
  },
  steps: {
    steps_pro1: dynamic(() => import("./pro/sections/steps-pro").then((m) => m.StepsPro1), { loading }),
    steps_pro2: dynamic(() => import("./pro/sections/steps-pro").then((m) => m.StepsPro2), { loading }),
    steps_pro3: dynamic(() => import("./pro/sections/steps-pro").then((m) => m.StepsPro3), { loading }),
    steps_pro4: dynamic(() => import("./pro/sections/steps-pro").then((m) => m.StepsPro4), { loading }),
    steps_pro5: dynamic(() => import("./pro/sections/steps-pro").then((m) => m.StepsPro5), { loading }),
    steps_pro6: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StepsPro6), { loading }),
    steps_pro7: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StepsPro7), { loading }),
    steps_pro8: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StepsPro8), { loading }),
    steps_pro9: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StepsPro9), { loading }),
    steps_pro10: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StepsPro10), { loading }),
    steps_pro11: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.StepsPro11), { loading }),
    steps_pro12: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.StepsPro12), { loading }),
  },
  mentor: {
    mentor_pro1: dynamic(() => import("./pro/sections/mentor-pro").then((m) => m.MentorPro1), { loading }),
    mentor_pro2: dynamic(() => import("./pro/sections/mentor-pro").then((m) => m.MentorPro2), { loading }),
    mentor_pro3: dynamic(() => import("./pro/sections/mentor-pro").then((m) => m.MentorPro3), { loading }),
    mentor_pro4: dynamic(() => import("./pro/sections/mentor-pro").then((m) => m.MentorPro4), { loading }),
    mentor_pro5: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.MentorPro5), { loading }),
    mentor_pro6: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.MentorPro6), { loading }),
    mentor_pro7: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.MentorPro7), { loading }),
    mentor_pro8: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.MentorPro8), { loading }),
    mentor_pro9: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.MentorPro9), { loading }),
  },
  stats: {
    stats_pro1: dynamic(() => import("./pro/sections/stats-pro").then((m) => m.StatsPro1), { loading }),
    stats_pro2: dynamic(() => import("./pro/sections/stats-pro").then((m) => m.StatsPro2), { loading }),
    stats_pro3: dynamic(() => import("./pro/sections/stats-pro").then((m) => m.StatsPro3), { loading }),
    stats_pro4: dynamic(() => import("./pro/sections/stats-pro").then((m) => m.StatsPro4), { loading }),
    stats_pro5: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StatsPro5), { loading }),
    stats_pro6: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StatsPro6), { loading }),
    stats_pro7: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StatsPro7), { loading }),
    stats_pro8: dynamic(() => import("./pro/sections/body-pro-plus").then((m) => m.StatsPro8), { loading }),
    stats_pro9: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.StatsPro9), { loading }),
  },
  testimonials: {
    testimonials_pro1: dynamic(() => import("./pro/sections/testimonials-pro").then((m) => m.TestimonialsPro1), { loading }),
    testimonials_pro2: dynamic(() => import("./pro/sections/testimonials-pro").then((m) => m.TestimonialsPro2), { loading }),
    testimonials_pro3: dynamic(() => import("./pro/sections/testimonials-pro").then((m) => m.TestimonialsPro3), { loading }),
    testimonials_pro4: dynamic(() => import("./pro/sections/testimonials-pro").then((m) => m.TestimonialsPro4), { loading }),
    testimonials_pro5: dynamic(() => import("./pro/sections/testimonials-pro").then((m) => m.TestimonialsPro5), { loading }),
    testimonials_pro6: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.TestimonialsPro6), { loading }),
    testimonials_pro7: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.TestimonialsPro7), { loading }),
    testimonials_pro8: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.TestimonialsPro8), { loading }),
    testimonials_pro9: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.TestimonialsPro9), { loading }),
    testimonials_pro10: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.TestimonialsPro10), { loading }),
  },
  offer: {
    offer_pro1: dynamic(() => import("./pro/sections/offer-pro").then((m) => m.OfferPro1), { loading }),
    offer_pro2: dynamic(() => import("./pro/sections/offer-pro").then((m) => m.OfferPro2), { loading }),
    offer_pro3: dynamic(() => import("./pro/sections/offer-pro").then((m) => m.OfferPro3), { loading }),
    offer_pro4: dynamic(() => import("./pro/sections/offer-pro").then((m) => m.OfferPro4), { loading }),
    offer_pro5: dynamic(() => import("./pro/sections/offer-pro").then((m) => m.OfferPro5), { loading }),
    offer_pro6: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.OfferPro6), { loading }),
    offer_pro7: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.OfferPro7), { loading }),
    offer_pro8: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.OfferPro8), { loading }),
    offer_pro9: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.OfferPro9), { loading }),
    offer_pro10: dynamic(() => import("./pro/sections/body-interactive").then((m) => m.OfferPro10), { loading }),
  },
  faq: {
    faq_pro1: dynamic(() => import("./pro/sections/faq-pro").then((m) => m.FaqPro1), { loading }),
    faq_pro2: dynamic(() => import("./pro/sections/faq-pro").then((m) => m.FaqPro2), { loading }),
    faq_pro3: dynamic(() => import("./pro/sections/faq-pro").then((m) => m.FaqPro3), { loading }),
    faq_pro4: dynamic(() => import("./pro/sections/faq-pro").then((m) => m.FaqPro4), { loading }),
    faq_pro5: dynamic(() => import("./pro/sections/faq-pro").then((m) => m.FaqPro5), { loading }),
    faq_pro6: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FaqPro6), { loading }),
    faq_pro7: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FaqPro7), { loading }),
    faq_pro8: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FaqPro8), { loading }),
    faq_pro9: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.FaqPro9), { loading }),
  },
  cta: {
    cta_pro1: dynamic(() => import("./pro/sections/cta-pro").then((m) => m.CtaPro1), { loading }),
    cta_pro2: dynamic(() => import("./pro/sections/cta-pro").then((m) => m.CtaPro2), { loading }),
    cta_pro3: dynamic(() => import("./pro/sections/cta-pro").then((m) => m.CtaPro3), { loading }),
    cta_pro4: dynamic(() => import("./pro/sections/cta-pro").then((m) => m.CtaPro4), { loading }),
    cta_pro5: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.CtaPro5), { loading }),
    cta_pro6: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.CtaPro6), { loading }),
    cta_pro7: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.CtaPro7), { loading }),
    cta_pro8: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.CtaPro8), { loading }),
    cta_pro9: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.CtaPro9), { loading }),
    cta_pro10: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.CtaPro10), { loading }),
  },
  footer: {
    footer_pro1: dynamic(() => import("./pro/sections/footer-pro").then((m) => m.FooterPro1), { loading }),
    footer_pro2: dynamic(() => import("./pro/sections/footer-pro").then((m) => m.FooterPro2), { loading }),
    footer_pro3: dynamic(() => import("./pro/sections/footer-pro").then((m) => m.FooterPro3), { loading }),
    footer_pro4: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FooterPro4), { loading }),
    footer_pro5: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FooterPro5), { loading }),
    footer_pro6: dynamic(() => import("./pro/sections/close-pro-plus").then((m) => m.FooterPro6), { loading }),
    footer_pro7: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.FooterPro7), { loading }),
    footer_pro8: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.FooterPro8), { loading }),
  },
  topics: {
    topics_pro1: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.TopicsPro1), { loading }),
    topics_pro2: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.TopicsPro2), { loading }),
    topics_pro3: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.TopicsPro3), { loading }),
    topics_pro4: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.TopicsPro4), { loading }),
    topics_pro5: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.TopicsPro5), { loading }),
  },
  audience: {
    audience_pro1: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AudiencePro1), { loading }),
    audience_pro2: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AudiencePro2), { loading }),
    audience_pro3: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AudiencePro3), { loading }),
    audience_pro4: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AudiencePro4), { loading }),
    audience_pro5: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.AudiencePro5), { loading }),
  },
  outcomes: {
    outcomes_pro1: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.OutcomesPro1), { loading }),
    outcomes_pro2: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.OutcomesPro2), { loading }),
    outcomes_pro3: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.OutcomesPro3), { loading }),
    outcomes_pro4: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.OutcomesPro4), { loading }),
    outcomes_pro5: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.OutcomesPro5), { loading }),
    outcomes_pro6: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.OutcomesPro6), { loading }),
  },
  compare: {
    compare_pro1: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.ComparePro1), { loading }),
    compare_pro2: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.ComparePro2), { loading }),
    compare_pro3: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.ComparePro3), { loading }),
    compare_pro4: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.ComparePro4), { loading }),
    compare_pro5: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.ComparePro5), { loading }),
  },
  agenda: {
    agenda_pro1: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AgendaPro1), { loading }),
    agenda_pro2: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AgendaPro2), { loading }),
    agenda_pro3: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AgendaPro3), { loading }),
    agenda_pro4: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AgendaPro4), { loading }),
    agenda_pro5: dynamic(() => import("./pro/sections/extras-pro").then((m) => m.AgendaPro5), { loading }),
    agenda_pro6: dynamic(() => import("./pro/sections/close-interactive").then((m) => m.AgendaPro6), { loading }),
  },
};

/** All image heroes share one component; the layout comes from `ctx.imageHero`. */
const ImageHero: SectionComponent<"hero"> = dynamic(() => import("./sections/hero-image").then((m) => m.ImageHero), { loading });

export function getVariant<K extends SectionKey>(section: K, id: string | undefined): SectionComponent<K> {
  if (section === "hero" && findImageHero(id)) return ImageHero as unknown as SectionComponent<K>;
  const proVariants = PRO_SECTION_VARIANTS[section] as Record<string, SectionComponent<K>>;
  if (id && proVariants[id]) return proVariants[id];
  const variants = ((SECTION_VARIANTS as Partial<Record<SectionKey, unknown>>)[section] ?? {}) as Record<string, SectionComponent<K>>;
  return (id && variants[id]) || variants[`${section}_1`] || proVariants[`${section}_pro1`];
}

/** Renders one section through the registry (unknown ids fall back to variant 1). */
export function RenderSection<K extends SectionKey>({
  name,
  variantId,
  content,
  ctx,
}: {
  name: K;
  variantId: string | undefined;
  content: SectionContentMap[K];
  ctx: PageContext;
}) {
  return createElement(getVariant(name, variantId), { content, ctx });
}
