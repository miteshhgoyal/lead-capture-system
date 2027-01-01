import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { LandingPage } from "@/components/landing/LandingPage";
import { resolvePage, toPartnerView } from "@/components/landing/page-context";
import { PreviewFocus } from "@/components/landing/pro/PreviewFocus";
import { FontPairingShell } from "@/components/landing/pro/fonts/FontPairingShell";
import "@/components/landing/sections/hero-image.css";
import { requireAdmin } from "@/lib/admin-auth";
import { canAccessPartner } from "@/lib/admin-scope";
import { dbConnect } from "@/lib/db";
import { Partner, type IPartner } from "@/lib/models/Partner";
import { buildDraftPage, parseDraft } from "@/lib/page-builder/draft";
import { getPartnerSession } from "@/lib/partner-auth";
import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Page preview", robots: { index: false, follow: false } };

/** Admins name a partner they may manage; partners only ever see their own page. */
async function allowedPartnerId(requested: unknown): Promise<string | null> {
  if (typeof requested === "string") {
    if (!isValidObjectId(requested)) return null;
    const admin = await requireAdmin().catch(() => null);
    return admin && (await canAccessPartner(admin, requested)) ? requested : null;
  }
  if (!PARTNER_PAGE_EDITING) return null;
  const session = await getPartnerSession();
  return session ? String(session._id) : null;
}

/** A partner page with one unpublished change, shown inside the layout preview panel. */
export default async function PagePreview(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await props.searchParams;
  const id = await allowedPartnerId(query.partner);
  if (!id) notFound();

  await dbConnect();
  const [partner, settings] = await Promise.all([Partner.findById(id).lean<IPartner | null>(), getSettings()]);
  if (!partner) notFound();

  const draft = parseDraft(query);
  const result = await buildDraftPage(partner, draft);
  if (!result.ok) {
    return <p className="p-10 text-center text-base text-ink">{result.error}</p>;
  }

  const { page } = result;
  const view = toPartnerView(partner);
  const shown = resolvePage({ partner: view, settings, isCustomPartner: true, plan: page }).order.filter(
    (k) => view.pageStyle !== "minimal" || k === "navbar" || k === "hero" || k === "footer"
  );
  const main: readonly string[] = shown.filter((k) => k !== "navbar" && k !== "footer");

  return (
    <>
      <PreviewFocus
        target={draft.section === "footer" ? "footer" : Math.max(0, main.indexOf(draft.section ?? "hero"))}
        note={
          !draft.section || shown.includes(draft.section)
            ? null
            : view.pageStyle === "minimal"
              ? "This partner uses a minimal page, so this section is not shown to visitors."
              : "This section is not shown to visitors on this page right now."
        }
      />
      <FontPairingShell pairing={page.themeConfig.fontPairing}>
        <LandingPage partner={view} settings={settings} isCustomPartner page={page} />
      </FontPairingShell>
    </>
  );
}
