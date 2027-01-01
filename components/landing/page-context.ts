import type { LogoStyle } from "@/lib/logo-style";
import type { IPartner } from "@/lib/models/Partner";
import type { PageStyle } from "@/lib/page-style";
import type { ColorMode } from "@/lib/color-mode";
import type { SiteSettingsData } from "@/lib/defaults";
import { getArchetypeWidgetBundle } from "@/lib/page-builder/archetype-data";
import { fillString, resolveSectionContent, type PlaceholderVars } from "@/lib/page-builder/resolve";
import { buildThemeVars } from "@/lib/page-builder/theme";
import { EMPTY_HERO_MEDIA, findImageHero, type HeroMedia } from "@/lib/page-builder/image-heroes";
import type {
  Archetype,
  ArtDirectionSpec,
  ComponentVariantMap,
  ContentConfig,
  LayoutConfig,
  NavLinkKey,
  PartnerSocialLinks,
  PartnerTestimonial,
  SectionContentMap,
  SectionKey,
  ThemeConfig,
} from "@/lib/page-builder/types";
import { SECTION_ANCHORS, type PageContext } from "./sections/types";

/** The partner fields the landing page needs: plain, serialisable values only. */
export interface PartnerView {
  name?: string;
  slug?: string;
  telegramLink?: string;
  whatsappLink?: string;
  tagline?: string;
  mentorBio?: string;
  logoUrl?: string;
  logoStyle?: LogoStyle;
  pageStyle?: PageStyle;
  colorMode?: ColorMode;
  theme?: { primaryColor?: string };
  testimonials?: PartnerTestimonial[];
  introVideoUrl?: string;
  heroMedia?: HeroMedia | null;
  socialLinks?: PartnerSocialLinks;
}

/** Picks the fields a page needs from a stored partner. */
export function toPartnerView(partner: IPartner): PartnerView {
  return {
    name: partner.name,
    slug: partner.slug,
    telegramLink: partner.telegramLink,
    whatsappLink: partner.whatsappGroupLink,
    tagline: partner.tagline,
    mentorBio: partner.mentorBio,
    logoUrl: partner.logoUrl,
    logoStyle: partner.logoStyle,
    pageStyle: partner.pageStyle,
    colorMode: partner.colorMode,
    theme: { primaryColor: partner.theme?.primaryColor },
    testimonials: (partner.testimonials ?? []).map((t) => ({ name: t.name, role: t.role, quote: t.quote })),
    introVideoUrl: partner.introVideoUrl,
    heroMedia: partner.heroMedia,
    socialLinks: partner.socialLinks,
  };
}

/** A saved page: which variant per section, what copy, which theme, in what order. */
export interface PagePlan {
  layoutConfig: LayoutConfig;
  contentConfig: ContentConfig;
  themeConfig: ThemeConfig;
  sectionOrder: SectionKey[];
  archetype?: Archetype;
  templateId?: string;
  artDirection?: ArtDirectionSpec;
  variantConfig?: ComponentVariantMap;
}

export interface ResolvedPage {
  ctx: PageContext;
  /** Sections to render, in order (testimonials is dropped when the partner has none). */
  order: SectionKey[];
  content: { [K in SectionKey]: SectionContentMap[K] };
  themeVars: Record<string, string>;
  vars: PlaceholderVars;
}

const NAV_KEYS: Partial<Record<SectionKey, NavLinkKey>> = {
  features: "features",
  steps: "steps",
  mentor: "mentor",
  offer: "offer",
  testimonials: "testimonials",
  faq: "faq",
};

export function resolvePage({
  partner,
  settings,
  isCustomPartner,
  plan,
  preview = false,
  formMode = "lead",
}: {
  partner?: PartnerView | null;
  settings: SiteSettingsData;
  isCustomPartner: boolean;
  plan: PagePlan;
  preview?: boolean;
  formMode?: "lead" | "partner";
}): ResolvedPage {
  const archetype: Archetype =
    plan.archetype ?? plan.themeConfig.archetype ?? "webinar";
  const niche = plan.themeConfig.niche ?? "general";
  const bundle = getArchetypeWidgetBundle(archetype);
  const brief = plan.themeConfig.brief;

  const brandName =
    brief?.brandName ||
    (isCustomPartner && partner?.name ? partner.name : archetype === "webinar" ? settings.brandName : "Studio Craft");
  const tagline =
    brief?.tagline || (isCustomPartner && partner?.tagline ? partner.tagline : undefined);
  const testimonials = isCustomPartner ? (partner?.testimonials ?? []) : [];

  const isTradingWebinar = archetype === "webinar" && niche === "trading";
  const defaultHeadline =
    archetype === "webinar" ? settings.headline : plan.contentConfig.hero.headline;
  const defaultSubheadline =
    archetype === "webinar" ? settings.subheadline : plan.contentConfig.hero.subheadline;
  // A partner's trading page speaks for the partner: the platform's own student counts and bio stay off it.
  const isPartnerRoom = !!isCustomPartner && !!plan.themeConfig.styleId && isTradingWebinar;
  const defaultTrustLine =
    brief?.proof?.[0] ||
    (isPartnerRoom
      ? "Free to join · no card needed"
      : archetype === "webinar"
      ? settings.trustLine || bundle.trustLine
      : bundle.trustLine);

  const vars: PlaceholderVars = {
    partnerName: brief?.brandName || partner?.name || (archetype === "webinar" ? settings.defaultMentorName : brandName),
    brand: brandName,
    headline: tagline ?? defaultHeadline,
    subheadline: defaultSubheadline,
    trustLine: defaultTrustLine,
    tagline: tagline ?? defaultSubheadline,
  };

  const order = plan.sectionOrder.filter(
    (k) => k !== "testimonials" || testimonials.length > 0
  );

  const content = Object.fromEntries(
    order.map((k) => [k, resolveSectionContent(k, plan.contentConfig[k], vars, { tagline })])
  ) as ResolvedPage["content"];

  const navLabels = (
    content.navbar ?? resolveSectionContent("navbar", plan.contentConfig.navbar, vars)
  ).links;
  const navLinks = order.flatMap((k) => {
    const navKey = NAV_KEYS[k];
    const anchor = SECTION_ANCHORS[k];
    return navKey && anchor ? [{ id: anchor, label: fillString(navLabels[navKey], vars) }] : [];
  });

  // Trading disclaimer (defaults.ts:92) is shown only when archetype is "webinar" AND niche is "trading" (or legacy pages).
  const isLegacyTrading = !plan.themeConfig.styleId && archetype === "webinar";
  const disclaimer =
    (isTradingWebinar || isLegacyTrading) && formMode !== "partner"
      ? settings.disclaimer || bundle.disclaimer
      : `${brandName} · ${bundle.disclaimer}`;

  const heroHasMarquee = plan.layoutConfig.hero === "hero_pro5";
  const ctaHasMarquee = plan.layoutConfig.cta === "cta_pro3" && !heroHasMarquee;

  const variantConfig = plan.variantConfig ?? plan.themeConfig.variantConfig;
  const invertedSections =
    plan.themeConfig.invertedSections ?? plan.artDirection?.invertedSections;
  const surfaceMode = plan.themeConfig.mode ?? plan.artDirection?.mode;

  const ctx: PageContext = {
    brandName,
    logoUrl: isCustomPartner
      ? partner?.logoUrl || ""
      : settings.logoUrl && settings.logoUrl !== "/tp-logo-light.png"
        ? settings.logoUrl
        : "/logo-light.png",
    logoStyle: isCustomPartner ? partner?.logoStyle : "logo",
    mentorName: vars.partnerName,
    mentorBio:
      partner?.mentorBio ||
      (archetype === "webinar" && !isPartnerRoom
        ? settings.defaultMentorBio
        : fillString(plan.contentConfig.mentor.body, vars)),
    telegramLink: (isCustomPartner ? partner?.telegramLink : "") || settings.defaultTelegramLink || "",
    whatsappLink: (isCustomPartner ? partner?.whatsappLink : "") || settings.defaultWhatsappLink || "",
    partnerSlug: partner?.slug || "direct",
    trustLine: vars.trustLine,
    disclaimer,
    faqs:
      archetype === "webinar"
        ? settings.faqs || []
        : bundle.faqs.map((f) => ({ q: fillString(f.q, vars), a: fillString(f.a, vars) })),
    testimonials,
    navLinks,
    preview,
    formMode,
    archetype,
    ctaMode: brief?.ctaMode ?? (archetype === "webinar" ? "form" : bundle.ctaMode),
    primaryCta: brief?.primaryCta,
    ctaHref: brief?.ctaHref,
    phone: brief?.phone,
    surfaceMode,
    variantConfig,
    invertedSections,
    disableCtaMarquee: heroHasMarquee,
    disableFooterMarquee: heroHasMarquee || ctaHasMarquee,
    ...(findImageHero(plan.layoutConfig.hero)
      ? {
          imageHero: {
            variantId: plan.layoutConfig.hero,
            media: partner?.heroMedia ?? EMPTY_HERO_MEDIA,
            stats: (content.stats ?? resolveSectionContent("stats", plan.contentConfig.stats, vars)).items.slice(0, 3),
          },
        }
      : {}),
    ...(plan.themeConfig.styleId ? { styleId: plan.themeConfig.styleId } : {}),
    ...(plan.themeConfig.headlineTreatment ? { headlineTreatment: plan.themeConfig.headlineTreatment } : {}),
    ...(isCustomPartner && partner?.introVideoUrl ? { introVideoUrl: partner.introVideoUrl } : {}),
    ...(isCustomPartner && partner?.socialLinks ? { socialLinks: partner.socialLinks } : {}),
  };

  const primary = (isCustomPartner ? partner?.theme?.primaryColor : settings.primaryColor) || undefined;
  return { ctx, order, content, themeVars: buildThemeVars(primary, plan.themeConfig), vars };
}
