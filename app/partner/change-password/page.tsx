import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSignedInPartner } from "@/lib/partner-auth";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const metadata: Metadata = { title: "Set your password", robots: { index: false, follow: false } };

export default async function ChangePasswordPage() {
  const partner = await getSignedInPartner();
  if (!partner) redirect("/partner/login");
  if (!partner.mustChangePassword) redirect("/partner/portal");
  return <ChangePasswordForm loginId={partner.loginId ?? ""} />;
}
