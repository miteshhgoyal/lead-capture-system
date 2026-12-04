import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPartnerSession } from "@/lib/partner-auth";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { SettingsSection } from "@/components/admin/FormField";
import { ContactEditor } from "@/components/partner/ContactEditor";
import { emailVerified, phoneVerified, verificationPolicy } from "@/lib/contact-verification";
import { PasswordForm } from "./PasswordForm";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const p = await getPartnerSession();
  if (!p) redirect("/partner/login");
  const policy = await verificationPolicy();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Account" highlight="Settings" description="Your contact details, Bynix referral and sign-in." />

      <SettingsSection
        title="Contact details"
        description={`Your official phone and email. ${policy.phone || policy.email ? "Changes are confirmed with a one-time code." : ""}`}
      >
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
      </SettingsSection>

      <SettingsForm initial={{ bynixReferralLink: p.bynixReferralLink ?? "" }} />

      <SettingsSection title="Login ID" description="Identifier used to sign in to the Partner Portal.">
        <div className="rounded-[6px] border border-stone-border bg-stone-canvas px-4 py-3 font-mono text-sm font-normal text-ink-black">
          {p.loginId || "Not set. Ask the admin."}
        </div>
      </SettingsSection>

      <PasswordForm />
    </div>
  );
}
