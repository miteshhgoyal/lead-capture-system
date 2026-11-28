import type { Metadata } from "next";
import { getPartnerSession } from "@/lib/partner-auth";
import { Card, PageHeader } from "@/components/admin/AdminPrimitives";
import { PasswordForm } from "./PasswordForm";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const p = (await getPartnerSession())!;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Your contact details, Bynix referral link and sign-in." />
      <SettingsForm
        initial={{
          email: p.email ?? "",
          phoneCountryCode: p.phoneCountryCode ?? "+91",
          phoneNumber: p.phoneNumber ?? "",
          bynixReferralLink: p.bynixReferralLink ?? "",
        }}
      />
      <Card>
        <p className="text-label font-semibold uppercase tracking-wider text-mute">Login ID</p>
        <p className="mt-1 font-mono text-cell text-ink">{p.loginId || "Not set. Ask the admin."}</p>
      </Card>
      <PasswordForm />
    </div>
  );
}
