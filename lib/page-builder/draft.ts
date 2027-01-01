import type { IPartner } from "../models/Partner";
import { draftPartnerPage, ensurePartnerPage } from "./persist";
import { applySectionVariant, applyStyleToLayout, SectionKeySchema, type PartnerLayoutState } from "./section-ops";
import type { PartnerPageConfig, SectionKey } from "./types";

/** One unpublished change, small enough to live in the preview's address. */
export interface DraftRequest {
  /** Full-page shuffle: the same seed gives the same page when it is published. */
  seed?: number;
  styleId?: string;
  section?: SectionKey;
  variantId?: string;
}

export function parseSeed(value: unknown): number | undefined {
  const n = typeof value === "string" && /^\d{1,10}$/.test(value) ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 0xffffffff ? n : undefined;
}

export function parseDraft(query: Record<string, string | string[] | undefined>): DraftRequest {
  const text = (key: string) => (typeof query[key] === "string" ? (query[key] as string).slice(0, 64) : undefined);
  const section = SectionKeySchema.safeParse(text("section"));
  return { seed: parseSeed(text("seed")), styleId: text("style"), section: section.success ? section.data : undefined, variantId: text("variant") };
}

/** The page as it would look once `draft` is published. Changes nothing that is saved. */
export async function buildDraftPage(partner: IPartner, draft: DraftRequest): Promise<{ ok: true; page: PartnerPageConfig } | { ok: false; error: string }> {
  const page = await ensurePartnerPage(partner);
  if (draft.seed !== undefined) return { ok: true, page: draftPartnerPage(partner, { pro: true, seed: draft.seed }) };

  const state: PartnerLayoutState = {
    layoutConfig: page.layoutConfig,
    themeConfig: page.themeConfig,
    lockedSections: partner.lockedSections ?? [],
    primaryColor: partner.theme?.primaryColor,
  };
  if (draft.styleId) {
    const res = applyStyleToLayout(state, draft.styleId);
    return res.ok ? { ok: true, page: { ...page, themeConfig: res.themeConfig, layoutConfig: res.layoutConfig } } : res;
  }
  if (draft.section && draft.variantId) {
    const res = applySectionVariant(state, draft.section, draft.variantId);
    return res.ok ? { ok: true, page: { ...page, layoutConfig: res.layoutConfig } } : res;
  }
  return { ok: true, page };
}
