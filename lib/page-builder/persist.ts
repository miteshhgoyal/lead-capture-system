import { Types } from "mongoose";
import { dbConnect } from "../db";
import { Partner, type IPartner } from "../models/Partner";
import { SiteSettings, type ISiteSettings } from "../models/SiteSettings";
import { cacheDel, cacheWrap } from "../redis";
import { generatePartnerPage, type GenerateOptions } from "./generate";
import { preserveLockedSections } from "./section-ops";
import type { PartnerPageConfig } from "./types";
import { generateProgramPage } from "./program";
import { findStyleSpec } from "./styles";
import { RETIRED_TEMPLATE_ID } from "../page-style";
import { hasPageConfig } from "./validate";

function toUpdate(config: PartnerPageConfig) {
  return {
    seed: config.seed,
    layoutConfig: config.layoutConfig,
    contentConfig: config.contentConfig,
    themeConfig: config.themeConfig,
    sectionOrder: config.sectionOrder,
    ...(config.archetype ? { archetype: config.archetype } : {}),
    ...(config.templateId ? { templateId: config.templateId } : {}),
    ...(config.artDirection ? { artDirection: config.artDirection } : {}),
    ...(config.variantConfig ? { variantConfig: config.variantConfig } : {}),
    ...(config.themeConfig?.styleId
      ? { originalLayoutConfig: config.layoutConfig, sectionHistory: {} }
      : {}),
  };
}

/**
 * Render-time fallback: if a partner has no config yet, generate one and save it exactly once.
 * The write is conditional, so two concurrent first requests cannot overwrite each other;
 * whichever write lost simply reads the winner's config back.
 */
export async function ensurePartnerPage(partner: IPartner): Promise<PartnerPageConfig> {
  const retired = (p: Partial<IPartner> | null) => p?.themeConfig?.templateId === RETIRED_TEMPLATE_ID;
  if (hasPageConfig(partner) && !retired(partner)) return partner;

  const generated = generatePartnerPage(partner, {
    pro: true,
    archetype: partner.archetype ?? partner.themeConfig?.archetype ?? undefined,
    brief: partner.brief ?? partner.themeConfig?.brief ?? undefined,
  });
  await dbConnect();
  const res = await Partner.updateOne(
    { _id: partner._id, $or: [{ seed: null }, { seed: { $exists: false } }, { layoutConfig: null }, { contentConfig: null }, { "themeConfig.templateId": RETIRED_TEMPLATE_ID }] },
    { $set: toUpdate(generated) }
  );
  if (res.modifiedCount > 0) return generated;

  const fresh = await Partner.findById(partner._id).lean<IPartner | null>();
  return hasPageConfig(fresh) && !retired(fresh) ? fresh : generated;
}

/** A shuffled page for this partner, not saved. The same seed and the same saved page always give the same result. */
export function draftPartnerPage(partner: IPartner, options: GenerateOptions = {}): PartnerPageConfig {
  const raw = generatePartnerPage(partner, {
    excludeStyleId: partner.themeConfig?.styleId ?? undefined,
    excludeLayoutConfig: partner.layoutConfig ?? undefined,
    ...options,
    archetype: options.archetype ?? partner.archetype ?? partner.themeConfig?.archetype ?? undefined,
    brief: options.brief ?? partner.brief ?? partner.themeConfig?.brief ?? undefined,
  });
  return preserveLockedSections(raw, {
    layoutConfig: partner.layoutConfig,
    lockedSections: partner.lockedSections,
    primaryColor: partner.theme?.primaryColor,
  });
}

/** Saves a shuffled page: the one previewed when a seed is given, otherwise a fresh draw. Returns the new config. */
export async function regeneratePartnerPage(id: string | Types.ObjectId, options: GenerateOptions = {}): Promise<PartnerPageConfig | null> {
  await dbConnect();
  const partner = await Partner.findById(id).lean<IPartner | null>();
  if (!partner) return null;
  const generated = draftPartnerPage(partner, options);
  await Partner.updateOne({ _id: partner._id }, { $set: toUpdate(generated) });
  await cacheDel(`partner:session:${String(partner._id)}`, `partner:page:${partner.slug}`);
  return generated;
}

/** A page switched to light whose style only exists in dark is shuffled into one that has a light look. */
export async function fitPageToColorMode(partner: Pick<IPartner, "_id" | "colorMode" | "themeConfig">): Promise<void> {
  const style = partner.themeConfig?.styleId ? findStyleSpec(partner.themeConfig.styleId) : null;
  if (partner.colorMode === "light" && style && !style.allowedModes.includes("light")) await regeneratePartnerPage(partner._id);
}

/** The $set payload that stores a generated page on a partner document. */
export { toUpdate as pageConfigUpdate };

/** The root page (`/`): the saved page from site settings, or null to keep the original design. */
export async function getRootPage(): Promise<PartnerPageConfig | null> {
  return cacheWrap(
    "root_page:main",
    300,
    async () => {
      try {
        await dbConnect();
        const doc = await SiteSettings.findOne({ key: "main" }).lean<ISiteSettings | null>();
        return hasPageConfig(doc) ? toUpdate(doc) : null;
      } catch (error) {
        console.error("[getRootPage] DB read failed, using the original design:", error);
        return null;
      }
    },
    { l1TtlMs: 10_000 }
  );
}

/** Admin action: shuffles the root page. `legacy` restores the original design. */
export async function regenerateRootPage(options: GenerateOptions = {}): Promise<PartnerPageConfig> {
  await dbConnect();
  // The root page is the Partner Program page: same shuffler, program copy.
  const generated = generateProgramPage(options);
  await SiteSettings.updateOne({ key: "main" }, { $set: toUpdate(generated) }, { upsert: true });
  await cacheDel("root_page:main", "settings:main");
  return generated;
}
