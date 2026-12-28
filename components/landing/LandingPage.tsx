import type { SiteSettingsData } from "@/lib/defaults";
import { generatePartnerPage } from "@/lib/page-builder/generate";
import { getProMotionPreset } from "@/lib/page-builder/motion-presets";
import { ForcedColorMode } from "./ForcedColorMode";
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
  const saved = page ?? ORIGINAL_PAGE;
  // A minimal page is the same design with only the header, the hero (with its form) and the footer.
  const minimal = isCustomPartner && formMode === "lead" && partner?.pageStyle === "minimal";
  const shaped: PagePlan = minimal ? { ...saved, sectionOrder: ["navbar", "hero", "footer"] } : saved;
  const forced = isCustomPartner && partner?.colorMode && partner.colorMode !== "auto" ? partner.colorMode : null;
  const plan: PagePlan = forced ? { ...shaped, themeConfig: { ...shaped.themeConfig, mode: forced } } : shaped;
  const resolved = resolvePage({ partner, settings, isCustomPartner, plan, preview, formMode });
  const proMotion = getProMotionPreset(plan.themeConfig.motionPreset);
  const animationStyle = proMotion ? proMotion.baseAnimationStyle : plan.themeConfig.animationStyle;

  return (
    <>
    {forced && <ForcedColorMode mode={forced} />}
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
    </>
  );
}
