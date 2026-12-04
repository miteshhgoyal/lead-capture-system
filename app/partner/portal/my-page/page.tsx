import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPartnerSession } from "@/lib/partner-auth";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { DEFAULT_LANDING_ACCENT } from "@/lib/theme-utils";
import { ShareLinkCard } from "../PortalClient";
import { MyPageForm } from "./MyPageForm";

export const metadata: Metadata = { title: "My Page" };
export const dynamic = "force-dynamic";

export default async function MyPage() {
  const p = await getPartnerSession();
  if (!p) redirect("/partner/login");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="My" highlight="Page" description="Your public landing page: name, logo, colour and links." />
      <ShareLinkCard slug={p.slug} />
      <MyPageForm
        initial={{
          name: p.name,
          telegramLink: p.telegramLink,
          whatsappGroupLink: p.whatsappGroupLink ?? "",
          tagline: p.tagline ?? "",
          mentorBio: p.mentorBio ?? "",
          logoUrl: p.logoUrl ?? "",
          primaryColor: p.theme?.primaryColor ?? DEFAULT_LANDING_ACCENT,
        }}
      />
    </div>
  );
}
