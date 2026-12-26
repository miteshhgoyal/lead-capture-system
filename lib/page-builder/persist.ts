import { Types } from "mongoose";
import { dbConnect } from "../db";
import { Partner, type IPartner } from "../models/Partner";
import { SiteSettings, type ISiteSettings } from "../models/SiteSettings";
import { cacheDel, cacheWrap } from "../redis";
import { generateLandingPage, isClubPage } from "./club";
import type { GenerateOptions } from "./generate";
import { preserveLockedSections } from "./section-ops";
import type { PartnerPageConfig } from "./types";
import { generateProgramPage } from "./program";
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
  if (hasPageConfig(partner)) return partner;

  const generated = generateLandingPage(partner, {
    archetype: partner.archetype ?? partner.themeConfig?.archetype ?? undefined,
    brief: partner.brief ?? partner.themeConfig?.brief ?? undefined,
  });
  await dbConnect();
  const res = await Partner.updateOne(
    { _id: partner._id, $or: [{ seed: null }, { seed: { $exists: false } }, { layoutConfig: null }, { contentConfig: null }] },
    { $set: toUpdate(generated) }
  );
  if (res.modifiedCount > 0) return generated;

  const fresh = await Partner.findById(partner._id).lean<IPartner | null>();
  return hasPageConfig(fresh) ? fresh : generated;
}

/** Admin action: draws a new seed and overwrites the saved page. Returns the new config. */
export async function regeneratePartnerPage(id: string | Types.ObjectId, options: GenerateOptions = {}): Promise<PartnerPageConfig | null> {
  await dbConnect();
  const partner = await Partner.findById(id).lean<IPartner | null>();
  if (!partner) return null;
  const raw = generateLandingPage(partner, {
    excludeStyleId: partner.themeConfig?.styleId ?? undefined,
    excludeLayoutConfig: partner.layoutConfig ?? undefined,
    archetype: options.archetype ?? partner.archetype ?? partner.themeConfig?.archetype ?? undefined,
    brief: options.brief ?? partner.brief ?? partner.themeConfig?.brief ?? undefined,
    ...options,
  });
  // Section locks belong to the randomised layouts; the club page has one fixed layout.
  const generated = isClubPage(raw)
    ? raw
    : preserveLockedSections(raw, {
        layoutConfig: partner.layoutConfig,
        lockedSections: partner.lockedSections,
        primaryColor: partner.theme?.primaryColor,
      });
  // A club page has neither of these: clear what an earlier Pro page left behind.
  const cleared = isClubPage(generated) ? { artDirection: null, variantConfig: null } : {};
  await Partner.updateOne({ _id: partner._id }, { $set: { ...toUpdate(generated), ...cleared } });
  await cacheDel(`partner:session:${String(partner._id)}`, `partner:page:${partner.slug}`);
  return generated;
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
