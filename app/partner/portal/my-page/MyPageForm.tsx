"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { LogoStylePicker } from "@/components/ui/LogoStylePicker";
import { PROFILE_IMAGE, type LogoStyle } from "@/lib/logo-style";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { Button, Field, Input, Textarea } from "@/components/admin/AdminPrimitives";
import { SettingsSection } from "@/components/admin/FormField";
import { useToast } from "@/components/admin/Toast";
import { SectionControlsPanel } from "@/components/landing/pro/SectionControlsPanel";
import type {
  ContentConfig,
  LayoutConfig,
  PartnerSocialLinks,
  PartnerTestimonial,
  SectionHistoryMap,
  SectionKey,
  ThemeConfig,
} from "@/lib/page-builder/types";
import { LANDING_ACCENT_PRESETS } from "@/lib/theme-utils";

const MAX_TESTIMONIALS = 6;

interface Initial {
  slug: string;
  name: string;
  telegramLink: string;
  whatsappGroupLink: string;
  tagline: string;
  mentorBio: string;
  logoUrl: string;
  logoStyle: LogoStyle;
  primaryColor: string;
  introVideoUrl: string;
  socialLinks: PartnerSocialLinks;
  testimonials: PartnerTestimonial[];
  layoutConfig?: LayoutConfig | null;
  themeConfig?: ThemeConfig | null;
  originalLayoutConfig?: Partial<LayoutConfig> | null;
  sectionHistory?: SectionHistoryMap | null;
  lockedSections?: SectionKey[] | null;
  contentConfig?: ContentConfig | null;
  sectionOrder?: SectionKey[] | null;
}

export function MyPageForm({ initial, proEnabled = false }: { initial: Initial; proEnabled?: boolean }) {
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
      const cleanedTestimonials = f.testimonials
        .map((t) => ({ name: t.name.trim(), role: t.role?.trim() || undefined, quote: t.quote.trim() }))
        .filter((t) => t.name && t.quote)
        .slice(0, MAX_TESTIMONIALS);

      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: f.name,
          telegramLink: f.telegramLink,
          whatsappGroupLink: f.whatsappGroupLink,
          tagline: f.tagline,
          mentorBio: f.mentorBio,
          logoUrl: f.logoUrl,
          logoStyle: f.logoStyle,
          primaryColor: f.primaryColor,
          introVideoUrl: f.introVideoUrl,
          socialLinks: f.socialLinks,
          testimonials: cleanedTestimonials,
        }),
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

  const showProControls = proEnabled || Boolean(f.themeConfig?.styleId);

  return (
    <div className="space-y-6">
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
          <Field
            label="Intro Video URL (optional)"
            hint="YouTube, Vimeo, or Cloudinary MP4 link shown in your hero / mentor showcase."
          >
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={f.introVideoUrl}
              onChange={(e) => set("introVideoUrl", e.target.value)}
              maxLength={500}
            />
          </Field>
        </SettingsSection>

        <SettingsSection
          title="Testimonials (up to 6)"
          description="Real learner reflections you have permission to publish. Hidden while empty."
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-mute">
              {f.testimonials.length} / {MAX_TESTIMONIALS} added
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={f.testimonials.length >= MAX_TESTIMONIALS}
              onClick={() => set("testimonials", [...f.testimonials, { name: "", role: "", quote: "" }])}
              icon={<Plus className="size-3.5" aria-hidden="true" />}
            >
              Add quote
            </Button>
          </div>
          {f.testimonials.map((t, idx) => (
            <div key={idx} className="space-y-2 rounded-xl border border-hairline bg-card p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Student name"
                  value={t.name}
                  maxLength={80}
                  onChange={(e) =>
                    set(
                      "testimonials",
                      f.testimonials.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x))
                    )
                  }
                />
                <Input
                  placeholder="City or role (optional)"
                  value={t.role ?? ""}
                  maxLength={80}
                  onChange={(e) =>
                    set(
                      "testimonials",
                      f.testimonials.map((x, j) => (j === idx ? { ...x, role: e.target.value } : x))
                    )
                  }
                />
              </div>
              <Textarea
                rows={2}
                placeholder="Their honest takeaway (10–400 chars)"
                value={t.quote}
                maxLength={400}
                onChange={(e) =>
                  set(
                    "testimonials",
                    f.testimonials.map((x, j) => (j === idx ? { ...x, quote: e.target.value } : x))
                  )
                }
              />
              <button
                type="button"
                onClick={() =>
                  set(
                    "testimonials",
                    f.testimonials.filter((_, j) => j !== idx)
                  )
                }
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-down hover:underline"
              >
                <Trash2 className="size-3.5" aria-hidden="true" /> Remove
              </button>
            </div>
          ))}
        </SettingsSection>

        <SettingsSection
          title="Community Links, Socials & Branding"
          description="Channel invite URLs, social profiles, logo image, and accent colour for your public lead page."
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
            <Field label="YouTube link (optional)">
              <Input
                type="url"
                placeholder="https://youtube.com/@..."
                value={f.socialLinks.youtube ?? ""}
                onChange={(e) => set("socialLinks", { ...f.socialLinks, youtube: e.target.value })}
              />
            </Field>
            <Field label="Instagram link (optional)">
              <Input
                type="url"
                placeholder="https://instagram.com/..."
                value={f.socialLinks.instagram ?? ""}
                onChange={(e) => set("socialLinks", { ...f.socialLinks, instagram: e.target.value })}
              />
            </Field>
            <Field label="X / Twitter link (optional)">
              <Input
                type="url"
                placeholder="https://x.com/..."
                value={f.socialLinks.twitter ?? ""}
                onChange={(e) => set("socialLinks", { ...f.socialLinks, twitter: e.target.value })}
              />
            </Field>
            <Field label="Website link (optional)">
              <Input
                type="url"
                placeholder="https://..."
                value={f.socialLinks.website ?? ""}
                onChange={(e) => set("socialLinks", { ...f.socialLinks, website: e.target.value })}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
            <Field label="Logo or profile picture" hint="PNG, JPG, WebP or SVG, max 2 MB">
              <label className="flex h-24 cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-dashed border-stone-muted bg-stone-canvas text-sm text-warm-gray transition hover:border-blue-edge">
                {f.logoUrl ? (
                  <img src={f.logoUrl} alt="Logo" className={f.logoStyle === "profile" ? `size-16 ${PROFILE_IMAGE}` : "max-h-16 max-w-[80%] object-contain"} />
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
            <LogoStylePicker value={f.logoStyle} onChange={(v) => set("logoStyle", v)} />
            </div>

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

      {showProControls && (
        <SectionControlsPanel
          key={`${f.themeConfig?.styleId ?? "legacy"}-${JSON.stringify(f.layoutConfig ?? {})}`}
          mode="partner"
          partnerName={f.name}
          partnerSlug={f.slug}
          primaryColor={f.primaryColor}
          testimonials={f.testimonials}
          contentConfig={f.contentConfig}
          sectionOrder={f.sectionOrder}
          layoutConfig={f.layoutConfig}
          themeConfig={f.themeConfig}
          originalLayoutConfig={f.originalLayoutConfig}
          sectionHistory={f.sectionHistory}
          lockedSections={f.lockedSections}
        />
      )}
    </div>
  );
}
