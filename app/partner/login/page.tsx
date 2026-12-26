import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSignedInPartner } from "@/lib/partner-auth";
import { PartnerLoginForm } from "./PartnerLoginForm";

export const metadata: Metadata = { title: "Partner Login", robots: { index: false, follow: false } };

export default async function PartnerLoginPage() {
  const partner = await getSignedInPartner();
  if (partner) redirect(partner.mustChangePassword ? "/partner/change-password" : "/partner/portal");
  return <PartnerLoginForm />;
}
