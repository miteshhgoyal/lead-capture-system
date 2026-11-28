"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { PhoneInput, isValidMobile } from "@/components/partner/ContactFields";

interface Values {
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  bynixReferralLink: string;
}

export function SettingsForm({ initial }: { initial: Values }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Values) => (val: string) => setV((s) => ({ ...s, [k]: val }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidMobile(v.phoneCountryCode, v.phoneNumber)) return showToast("Enter a valid mobile number first.", "error");
    setBusy(true);
    try {
      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: v.email,
          phoneCountryCode: v.phoneCountryCode,
          phoneNumber: v.phoneNumber,
          bynixReferralLink: v.bynixReferralLink.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; clubSynced?: boolean };
      if (res.ok && data.ok) {
        showToast(data.clubSynced ? "Saved. Your club account login now uses the new details." : "Settings saved.", "success");
        router.refresh();
      } else showToast(data.error ?? "Could not save.", "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Card className="space-y-4">
        <h2 className="font-semibold text-ink">Contact details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Official phone number" required>
            <PhoneInput code={v.phoneCountryCode} number={v.phoneNumber} onCode={set("phoneCountryCode")} onNumber={set("phoneNumber")} required />
          </Field>
          <Field label="Official email" required>
            <Input type="email" required value={v.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" />
          </Field>
        </div>
        <p className="text-meta text-mute">
          These are your official details. If your club account is open, changing the phone or email moves its login to the new
          ones and signs out the old number.
        </p>
        <div className="border-t border-hairline pt-4">
          <Field label="Your Bynix referral link" hint="Saved for later">
            <Input
              type="url"
              value={v.bynixReferralLink}
              onChange={(e) => set("bynixReferralLink")(e.target.value)}
              placeholder="https://…"
            />
          </Field>
          <p className="mt-1.5 text-meta text-mute">You get this link from Bynix after opening your account. We&apos;ll use it for your leads later.</p>
        </div>
        <Button type="submit" loading={busy}>Save settings</Button>
      </Card>
    </form>
  );
}
