"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import { Button, Field, Input, Textarea } from "@/components/admin/AdminPrimitives";
import { SettingsSection } from "@/components/admin/FormField";
import { useToast } from "@/components/admin/Toast";
import { LANDING_ACCENT_PRESETS } from "@/lib/theme-utils";

interface Initial {
  name: string;
  telegramLink: string;
  whatsappGroupLink: string;
  tagline: string;
  mentorBio: string;
  logoUrl: string;
  primaryColor: string;
}

export function MyPageForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Initial>(k: K, v: Initial[K]) => setF((p) => ({ ...p, [k]: v }));

  const onLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return showToast("Logo must be under 2 MB.", "error");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/partners/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.ok && data.ok && data.url) set("logoUrl", data.url);
      else showToast(data.error ?? "Logo upload failed.", "error");
    } catch {
      showToast("Network error while uploading.", "error");
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        showToast("Saved. Your public page is updated.", "success");
        router.refresh();
      } else showToast(data.error ?? "Could not save.", "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <SettingsSection
        title="Profile & Copy"
        description="Your display name, headline, and bio shown on your public landing page."
      >
        <Field label="Name" required>
          <Input value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={100} />
        </Field>
        <Field label="Tagline">
          <Input value={f.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={200} />
        </Field>
        <Field label="About you">
          <Textarea value={f.mentorBio} onChange={(e) => set("mentorBio", e.target.value)} rows={4} maxLength={1000} />
        </Field>
      </SettingsSection>

      <SettingsSection
        title="Community Links & Branding"
        description="Channel invite URLs, logo image, and accent colour for your public lead page."
        footer={
          <Button type="submit" loading={saving} disabled={uploading}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Telegram link" required>
            <Input type="url" value={f.telegramLink} onChange={(e) => set("telegramLink", e.target.value)} required />
          </Field>
          <Field label="WhatsApp group link">
            <Input type="url" value={f.whatsappGroupLink} onChange={(e) => set("whatsappGroupLink", e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Logo" hint="PNG, JPG, WebP or SVG, max 2 MB">
            <label className="flex h-24 cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-dashed border-stone-muted bg-stone-canvas text-sm text-warm-gray transition hover:border-blue-edge">
              {f.logoUrl ? (
                <img src={f.logoUrl} alt="Logo" className="max-h-16 max-w-[80%] object-contain" />
              ) : uploading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Uploading…
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <ImagePlus className="size-4" strokeWidth={1.5} aria-hidden="true" /> Upload logo
                </span>
              )}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={onLogo} className="sr-only" />
            </label>
          </Field>

          <Field label="Public page colour">
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {LANDING_ACCENT_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Use colour ${c}`}
                  onClick={() => set("primaryColor", c)}
                  className={`size-8 rounded-full border-2 transition ${
                    f.primaryColor === c ? "border-ink scale-105" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={f.primaryColor}
                onChange={(e) => set("primaryColor", e.target.value)}
                aria-label="Custom colour"
                className="size-8 cursor-pointer rounded-full border border-hairline bg-transparent p-0"
              />
            </div>
          </Field>
        </div>
      </SettingsSection>
    </form>
  );
}
