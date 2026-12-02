"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input } from "@/components/admin/AdminPrimitives";
import { SettingsSection } from "@/components/admin/FormField";
import { useToast } from "@/components/admin/Toast";

/** The partner's Bynix referral code or link (saved now, used later). */
export function SettingsForm({ initial }: { initial: { bynixReferralLink: string } }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [ref, setRef] = useState(initial.bynixReferralLink);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bynixReferralLink: ref.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        showToast("Referral saved.", "success");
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
      <SettingsSection
        title="Bynix referral"
        description="You get this from Bynix after creating your account."
        footer={
          <Button type="submit" loading={busy} disabled={ref.trim() === initial.bynixReferralLink}>
            Save referral
          </Button>
        }
      >
        <Field label="Your Bynix referral code or link" hint="Saved for later">
          <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="ABC123 or https://…" maxLength={500} />
        </Field>
      </SettingsSection>
    </form>
  );
}
