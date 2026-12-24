import { revalidatePath } from "next/cache";
import { dbConnect } from "../db";
import { Partner, type IPartner } from "../models/Partner";
import { HeroImageSaveSchema } from "./image-heroes";
import { ensurePartnerPage } from "./persist";
import { invalidatePartnerCache } from "../partner-auth";
import {
  applySectionVariant,
  applyStyleToLayout,
  describeVariant,
  getAvailableVariantsForSection,
  pickNextSectionVariant,
  resetSectionVariant,
  SectionChooseInputSchema,
  SectionShuffleInputSchema,
  undoSectionVariant,
  type PartnerLayoutState,
} from "./section-ops";
import type { LayoutConfig, SectionKey } from "./types";

async function loadState(partner: IPartner): Promise<PartnerLayoutState> {
  const page = await ensurePartnerPage(partner);
  return {
    layoutConfig: page.layoutConfig,
    themeConfig: page.themeConfig,
    originalLayoutConfig: partner.originalLayoutConfig ?? page.layoutConfig,
    sectionHistory: partner.sectionHistory ?? {},
    lockedSections: partner.lockedSections ?? [],
    primaryColor: partner.theme?.primaryColor,
  };
}

function tryRevalidate(slug: string, partnerId?: unknown) {
  if (partnerId !== undefined) {
    void invalidatePartnerCache(partnerId, slug);
  }
  try {
    revalidatePath(`/${slug}`);
  } catch {
    // Ignore cache revalidation outside request lifecycle (e.g. tests)
  }
}

export async function handleSectionShuffleAction(partner: IPartner, rawBody: unknown) {
  const parsed = SectionShuffleInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid section request" } };
  }

  await dbConnect();
  const d = parsed.data;
  const state = await loadState(partner);
  const section = d.section as SectionKey;

  if (d.action === "lock" || d.action === "unlock") {
    const prevLocked = new Set(state.lockedSections ?? []);
    if (d.action === "lock") prevLocked.add(section);
    else prevLocked.delete(section);
    const lockedSections = Array.from(prevLocked);
    await Partner.updateOne({ _id: partner._id }, { $set: { lockedSections } });
    tryRevalidate(partner.slug, partner._id);
    return { status: 200, body: { ok: true, section, lockedSections } };
  }

  if (d.action === "undo") {
    const res = undoSectionVariant(state, section);
    if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };
    await Partner.updateOne(
      { _id: partner._id },
      {
        $set: {
          [`layoutConfig.${section}`]: res.layoutConfig[section],
          [`sectionHistory.${section}`]: res.sectionHistory[section] ?? [],
        },
      }
    );
    tryRevalidate(partner.slug, partner._id);
    return {
      status: 200,
      body: {
        ok: true,
        section,
        variantId: res.layoutConfig[section],
        variant: describeVariant(res.layoutConfig[section] ?? "", section),
        layoutConfig: res.layoutConfig,
        sectionHistory: res.sectionHistory,
      },
    };
  }

  if (d.action === "reset") {
    const res = resetSectionVariant(state, section);
    if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };
    await Partner.updateOne(
      { _id: partner._id },
      {
        $set: {
          [`layoutConfig.${section}`]: res.layoutConfig[section],
          [`sectionHistory.${section}`]: res.sectionHistory[section] ?? [],
          [`originalLayoutConfig.${section}`]: (res.originalLayoutConfig as Partial<LayoutConfig>)[section] ?? res.layoutConfig[section],
        },
      }
    );
    tryRevalidate(partner.slug, partner._id);
    return {
      status: 200,
      body: {
        ok: true,
        section,
        variantId: res.layoutConfig[section],
        variant: describeVariant(res.layoutConfig[section] ?? "", section),
        layoutConfig: res.layoutConfig,
        sectionHistory: res.sectionHistory,
      },
    };
  }

  if (d.action === "apply") {
    const targetId = d.variantId;
    if (!targetId) return { status: 400, body: { ok: false, error: "variantId is required for apply" } };
    const res = applySectionVariant(state, section, targetId);
    if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };
    await Partner.updateOne(
      { _id: partner._id },
      {
        $set: {
          [`layoutConfig.${section}`]: res.layoutConfig[section],
          [`sectionHistory.${section}`]: res.sectionHistory[section] ?? [],
          [`originalLayoutConfig.${section}`]: (res.originalLayoutConfig as Partial<LayoutConfig>)[section] ?? state.layoutConfig[section],
        },
      }
    );
    tryRevalidate(partner.slug, partner._id);
    return {
      status: 200,
      body: {
        ok: true,
        section,
        variantId: res.layoutConfig[section],
        variant: describeVariant(res.layoutConfig[section] ?? "", section),
        layoutConfig: res.layoutConfig,
        sectionHistory: res.sectionHistory,
        available: getAvailableVariantsForSection(section, { ...state, layoutConfig: res.layoutConfig }),
      },
    };
  }

  // Default: preview (or style preview not used here -> shuffle candidate without mutating DB)
  const next = pickNextSectionVariant(state, section, { exclude: d.exclude, seed: d.seed });
  if (!next.ok) {
    return {
      status: 200,
      body: {
        ok: true,
        noAlternative: true,
        message: next.message,
        section,
        currentVariantId: state.layoutConfig[section],
        available: next.available,
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      noAlternative: false,
      section,
      candidate: next.variant,
      currentVariantId: state.layoutConfig[section],
      available: next.available,
      relaxedHistory: next.relaxedHistory,
    },
  };
}

/** Saves the chosen image hero (layout + images + placement) in one write, so visitors never see a half-applied mix. */
export async function handleHeroImageSave(partner: IPartner, rawBody: unknown) {
  const parsed = HeroImageSaveSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid hero settings" } };
  }

  await dbConnect();
  const { variantId, media } = parsed.data;
  const state = await loadState(partner);
  const res = applySectionVariant(state, "hero", variantId);
  if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };

  await Partner.updateOne(
    { _id: partner._id },
    {
      $set: {
        heroMedia: media,
        "layoutConfig.hero": variantId,
        // Whole objects: both are null on older pages, where a dotted path cannot be set.
        sectionHistory: res.sectionHistory,
        originalLayoutConfig: res.originalLayoutConfig,
      },
    }
  );
  tryRevalidate(partner.slug, partner._id);
  return {
    status: 200,
    body: { ok: true, heroMedia: media, layoutConfig: res.layoutConfig, sectionHistory: res.sectionHistory },
  };
}

export async function handleSectionChooseAction(partner: IPartner, rawBody: unknown) {
  const parsed = SectionChooseInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid choice request" } };
  }

  await dbConnect();
  const d = parsed.data;
  const state = await loadState(partner);

  if (d.styleId && !d.section) {
    const res = applyStyleToLayout(state, d.styleId);
    if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };
    if (!d.preview) {
      await Partner.updateOne(
        { _id: partner._id },
        {
          $set: {
            themeConfig: res.themeConfig,
            layoutConfig: res.layoutConfig,
          },
        }
      );
      tryRevalidate(partner.slug, partner._id);
    }
    return {
      status: 200,
      body: {
        ok: true,
        preview: Boolean(d.preview),
        themeConfig: res.themeConfig,
        layoutConfig: res.layoutConfig,
      },
    };
  }

  if (!d.section || !d.variantId) {
    return { status: 400, body: { ok: false, error: "Provide section and variantId, or styleId." } };
  }

  const section = d.section as SectionKey;
  const res = applySectionVariant(state, section, d.variantId);
  if (!res.ok) return { status: 400, body: { ok: false, error: res.error } };

  if (!d.preview) {
    await Partner.updateOne(
      { _id: partner._id },
      {
        $set: {
          [`layoutConfig.${section}`]: res.layoutConfig[section],
          [`sectionHistory.${section}`]: res.sectionHistory[section] ?? [],
          [`originalLayoutConfig.${section}`]: (res.originalLayoutConfig as Partial<LayoutConfig>)[section] ?? state.layoutConfig[section],
        },
      }
    );
    tryRevalidate(partner.slug, partner._id);
  }

  return {
    status: 200,
    body: {
      ok: true,
      preview: Boolean(d.preview),
      section,
      variantId: res.layoutConfig[section],
      variant: describeVariant(res.layoutConfig[section] ?? "", section),
      layoutConfig: res.layoutConfig,
      sectionHistory: res.sectionHistory,
      available: getAvailableVariantsForSection(section, { ...state, layoutConfig: res.layoutConfig }),
    },
  };
}
