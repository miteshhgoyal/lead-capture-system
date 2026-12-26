import type { SiteSettingsData } from "@/lib/defaults";
import { clubExtrasOf, generateClubPage, isClubPage } from "@/lib/page-builder/club";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { getProMotionPreset } from "@/lib/page-builder/motion-presets";
import { ClubPage } from "./club/ClubPage";
import { LandingPageClient } from "./LandingPageClient";
import { resolvePage, type PagePlan, type PartnerView } from "./page-context";

interface LandingPageProps {
  partner?: PartnerView | null;
  settings: SiteSettingsData;
  isCustomPartner?: boolean;
  /** The partner's saved page. Omitted for the root page, which renders the original design. */
  page?: PagePlan | null;
  /** Dev preview: renders the lead form as an inert placeholder. */
  preview?: boolean;
  /** `partner` swaps the hero's lead form for the partner sign-up form (the `/` page). */
  formMode?: "lead" | "partner";
}

/** The original design: variant 1 and the original copy for every section (computed server-side only). */
const ORIGINAL_PAGE: PagePlan = generatePartnerPage({}, { legacy: true, seed: 0 });

/** Server wrapper: resolves page copy, theme tokens and section order before handing off to the thin client shell. */
export function LandingPage({
  partner,
  settings,
  isCustomPartner = false,
  page,
  preview = false,
  formMode = "lead",
}: LandingPageProps) {
  const plan = page ?? ORIGINAL_PAGE;

  const minimal = isCustomPartner && partner?.pageStyle === "minimal";
  if (formMode === "lead" && (minimal || isClubPage(plan))) {
    // A partner with an older saved layout who picks "minimal" gets the club wording, derived on the fly.
    const club: PagePlan = isClubPage(plan) ? plan : generateClubPage({ theme: partner?.theme }, { seed: plan.seed ?? 0 });
    const resolved = resolvePage({ partner, settings, isCustomPartner, plan: club, preview, formMode });
    return (
      <ClubPage
        resolved={resolved}
        extras={clubExtrasOf(club.contentConfig)}
        vars={resolved.vars}
        primaryColor={(isCustomPartner ? partner?.theme?.primaryColor : settings.primaryColor) || undefined}
        minimal={minimal}
      />
    );
  }

  const resolved = resolvePage({ partner, settings, isCustomPartner, plan, preview, formMode });
  const proMotion = getProMotionPreset(plan.themeConfig.motionPreset);
  const animationStyle = proMotion ? proMotion.baseAnimationStyle : plan.themeConfig.animationStyle;

  return (
    <LandingPageClient
      resolved={{
        order: resolved.order,
        content: resolved.content,
        ctx: resolved.ctx,
        themeVars: resolved.themeVars,
      }}
      layoutConfig={plan.layoutConfig}
      animationStyle={animationStyle}
      buttonStyle={plan.themeConfig.buttonStyle}
      typeStyle={plan.themeConfig.typeStyle}
      backdrop={plan.themeConfig.backdrop}
      surface={plan.themeConfig.surface}
      formMode={formMode}
      isPro={Boolean(plan.themeConfig.styleId)}
      styleId={plan.themeConfig.styleId}
      surfaceMode={plan.themeConfig.mode ?? plan.artDirection?.mode}
      sectionRhythm={plan.themeConfig.sectionRhythm ?? plan.artDirection?.sectionRhythm}
      invertedSections={plan.themeConfig.invertedSections ?? plan.artDirection?.invertedSections}
      variantConfig={plan.variantConfig ?? plan.themeConfig.variantConfig}
    />
  );
}
