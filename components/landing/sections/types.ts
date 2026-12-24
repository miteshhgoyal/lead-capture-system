import type { LogoStyle } from "@/lib/logo-style";
import type { ComponentType } from "react";
import type { HeroMedia } from "@/lib/page-builder/image-heroes";
import type {
  Archetype,
  ComponentVariantMap,
  CtaMode,
  PartnerSocialLinks,
  PartnerTestimonial,
  SectionContentMap,
  SectionKey,
  StatItem,
  SurfaceMode,
} from "@/lib/page-builder/types";

/** Resolved, render-ready data shared by every section (partner fields override pool content). */
export interface PageContext {
  brandName: string;
  logoUrl: string;
  /** "profile": show the image in a 1:1 circle. */
  logoStyle?: LogoStyle;
  mentorName: string;
  mentorBio: string;
  /** Community links are only shown on the lead form's success screen. Empty = not offered. */
  telegramLink: string;
  whatsappLink: string;
  partnerSlug: string;
  trustLine: string;
  disclaimer: string;
  /** Admin-editable FAQs from site settings (used when a FAQ set doesn't carry its own). */
  faqs: { q: string; a: string }[];
  /** The partner's own testimonials. Empty means the testimonials section is not rendered. */
  testimonials: PartnerTestimonial[];
  /** Anchor links for sections present on the page, in page order, already labelled. */
  navLinks: { id: string; label: string }[];
  /** Dev preview: the lead form is replaced by a static placeholder so nothing can be submitted. */
  preview?: boolean;
  /** Which form the hero shows: the visitor lead form (default) or the partner sign-up form. */
  formMode?: "lead" | "partner";
  /** Optional Pro Library context fields (omitted on legacy pages). */
  styleId?: string;
  headlineTreatment?: string;
  introVideoUrl?: string;
  socialLinks?: PartnerSocialLinks;
  /** Generator v2 context metadata (defaults preserve legacy webinar behavior). */
  archetype?: Archetype;
  ctaMode?: CtaMode;
  primaryCta?: string;
  ctaHref?: string;
  phone?: string;
  surfaceMode?: SurfaceMode;
  variantConfig?: ComponentVariantMap;
  invertedSections?: readonly SectionKey[];
  disableFooterMarquee?: boolean;
  disableCtaMarquee?: boolean;
  /** Set when the page uses one of the image hero layouts. */
  imageHero?: { variantId: string; media: HeroMedia; stats: StatItem[] };
}

/** Every variant of a section takes exactly these props so they are interchangeable. */
export interface SectionProps<K extends SectionKey> {
  content: SectionContentMap[K];
  ctx: PageContext;
}

export type SectionComponent<K extends SectionKey> = ComponentType<SectionProps<K>>;

/** Anchor ids used by nav links and `href="#..."` targets. */
export const SECTION_ANCHORS: Partial<Record<SectionKey, string>> = {
  features: "learn",
  steps: "how",
  mentor: "mentor",
  stats: "stats",
  testimonials: "reviews",
  offer: "offer",
  faq: "faq",
  audience: "for-you",
  outcomes: "outcomes",
  compare: "compare",
  agenda: "agenda",
  topics: "topics",
};
