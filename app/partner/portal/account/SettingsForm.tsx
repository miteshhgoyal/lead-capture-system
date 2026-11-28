"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { PhoneInput } from "@/components/partner/ContactFields";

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
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        showToast("Settings saved.", "success");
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
