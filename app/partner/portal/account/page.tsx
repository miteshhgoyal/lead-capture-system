import type { Metadata } from "next";
import { getPartnerSession } from "@/lib/partner-auth";
import { Card, PageHeader } from "@/components/admin/AdminPrimitives";
import { ContactEditor } from "@/components/partner/ContactEditor";
import { emailVerified, phoneVerified, verificationPolicy } from "@/lib/contact-verification";
import { PasswordForm } from "./PasswordForm";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const p = (await getPartnerSession())!;
  const policy = await verificationPolicy();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Your contact details, Bynix referral and sign-in." />
      <Card className="space-y-4">
        <div>
          <h2 className="font-semibold text-ink">Contact details</h2>
          <p className="text-meta text-mute">Your official phone and email. {policy.phone || policy.email ? "Changes are confirmed with a one-time code." : ""}</p>
        </div>
        <ContactEditor
          clubOpen={p.club?.status === "opened"}
          c={{
            email: p.email ?? "",
            phoneCountryCode: p.phoneCountryCode ?? "+91",
            phoneNumber: p.phoneNumber ?? "",
            verifyPhone: policy.phone,
            verifyEmail: policy.email,
            phoneVerified: phoneVerified(p),
            emailVerified: emailVerified(p),
          }}
        />
      </Card>
      <SettingsForm initial={{ bynixReferralLink: p.bynixReferralLink ?? "" }} />
      <Card>
        <p className="text-label font-semibold uppercase tracking-wider text-mute">Login ID</p>
        <p className="mt-1 font-mono text-cell text-ink">{p.loginId || "Not set. Ask the admin."}</p>
      </Card>
      <PasswordForm />
    </div>
  );
}
