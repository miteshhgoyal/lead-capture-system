import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ForcedColorMode } from "@/components/landing/ForcedColorMode";
import { JoinExperience } from "@/components/partner/JoinExperience";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SITE_TYPE } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getPartnerSession } from "@/lib/partner-auth";
import "@/components/partner-landing/landing.css";

const title = "Become a Partner";
const description = "Create your own lead page in a few minutes and watch it take shape as you type. Free to join.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/join" }, openGraph: { title, description, url: "/join", type: "website", siteName: "Free Course Link" } };
export const dynamic = "force-dynamic";

/** Partner sign-up: the form beside a live preview of the page it makes. */
export default async function JoinPage() {
  if (await getPartnerSession()) redirect("/partner/portal");
  return (
    <div className={`${SITE_TYPE} partner-landing flex min-h-dvh flex-col bg-night text-pure-white`}>
      <ForcedColorMode mode="light" />
      <SiteHeader joining />
      <JoinExperience />
      <SiteFooter />
    </div>
  );
}
