import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { getPartnerSession } from "@/lib/partner-auth";
import { isProLibraryEnabled } from "@/lib/page-builder/flags";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { DEFAULT_LANDING_ACCENT } from "@/lib/theme-utils";
import { ShareLinkCard } from "../PortalClient";
import { MyPageForm } from "./MyPageForm";

export const metadata: Metadata = { title: "My Page" };
export const dynamic = "force-dynamic";

export default async function MyPage() {
  if (!PARTNER_PAGE_EDITING) notFound();
  const p = await getPartnerSession();
  if (!p) redirect("/partner/login");
  const proEnabled = isProLibraryEnabled();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="My" highlight="Page" description="Your public landing page: name, logo, colour, links, testimonials and layout." />
      <ShareLinkCard slug={p.slug} />
      <MyPageForm
        key={`${p.themeConfig?.styleId ?? "legacy"}-${p.seed ?? 0}-${JSON.stringify(p.layoutConfig ?? {})}`}
        proEnabled={proEnabled}
        initial={{
          slug: p.slug,
          name: p.name,
          telegramLink: p.telegramLink,
          whatsappGroupLink: p.whatsappGroupLink ?? "",
          tagline: p.tagline ?? "",
          mentorBio: p.mentorBio ?? "",
          logoUrl: p.logoUrl ?? "",
          logoStyle: p.logoStyle ?? "logo",
          primaryColor: p.theme?.primaryColor ?? DEFAULT_LANDING_ACCENT,
          introVideoUrl: p.introVideoUrl ?? "",
          socialLinks: {
            youtube: p.socialLinks?.youtube ?? "",
            instagram: p.socialLinks?.instagram ?? "",
            twitter: p.socialLinks?.twitter ?? "",
            website: p.socialLinks?.website ?? "",
          },
          testimonials: p.testimonials ?? [],
          layoutConfig: p.layoutConfig ?? null,
          themeConfig: p.themeConfig ?? null,
          originalLayoutConfig: p.originalLayoutConfig ?? null,
          sectionHistory: p.sectionHistory ?? null,
          lockedSections: p.lockedSections ?? null,
          contentConfig: p.contentConfig ?? null,
          sectionOrder: p.sectionOrder ?? null,
        }}
      />
    </div>
  );
}
