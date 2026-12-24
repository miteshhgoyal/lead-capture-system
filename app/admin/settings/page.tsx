"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Shuffle, X } from "lucide-react";
import {
  Button,
  Checkbox,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Skeleton,
  Textarea,
} from "@/components/admin/AdminPrimitives";
import { SettingsSection } from "@/components/admin/FormField";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { DEFAULT_LANDING_ACCENT } from "@/lib/theme-utils";
import type { SiteSettingsData } from "@/lib/defaults";

const NAV_SECTIONS = [
  { id: "landing-defaults", label: "Landing Page Defaults" },
  { id: "onboarding-telegram", label: "Onboarding & Telegram" },
  { id: "admin-security", label: "Administrator Password" },
] as const;

export default function SettingsPage() {
  const { showToast } = useToast();

  const [settings, setSettings] = useState<SiteSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [shuffleOpen, setShuffleOpen] = useState(false);
  const [namesText, setNamesText] = useState("");
  const [activeNav, setActiveNav] = useState<string>("landing-defaults");

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (!res.ok || !data.ok || !data.settings) {
        throw new Error(data.error || "Failed to load settings");
      }
      setSettings(data.settings);
      setNamesText((data.settings.telegramSenderNames ?? []).join("\n"));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load settings";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSettings((prev) => (prev ? { ...prev, logoUrl: data.url } : prev));
        showToast("Logo uploaded. Save settings to apply it.", "success");
      } else {
        showToast(data.error || "Logo upload failed", "error");
      }
    } catch {
      showToast("Network error uploading logo", "error");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleShuffle = async (original: boolean) => {
    try {
      const res = await fetch("/api/admin/settings/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ original }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(original ? "Root page restored to the original design" : "Root page shuffled", "success");
      } else {
        showToast(json.error || "Failed to shuffle page", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setShuffleOpen(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    startSaving(async () => {
      try {
        const res = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...settings, telegramSenderNames: namesText }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          if (data.settings) {
            setSettings(data.settings);
            setNamesText((data.settings.telegramSenderNames ?? []).join("\n"));
          }
          showToast("Settings updated successfully", "success");
        } else {
          showToast(data.error || "Failed to update settings", "error");
        }
      } catch {
        showToast("Network error saving settings", "error");
      }
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast("Admin password changed successfully", "success");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        showToast(data.error || "Failed to change password", "error");
      }
    } catch {
      showToast("Network error changing password", "error");
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="System"
        highlight="Settings"
        description="Configure default webinar landing page copy, community links, partner onboarding, and administrator access."
      />

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-3 space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="lg:col-span-9 space-y-6">
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      ) : error || !settings ? (
        <ErrorState message={error ?? "Unable to load settings."} onRetry={() => void loadSettings()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Settings Sub-nav */}
          <nav aria-label="Settings sections" className="lg:col-span-3">
            <div className="sticky top-6 space-y-1 portal-card rounded-xl border border-stone-border bg-pure-white p-2 shadow-seline-md">
              {NAV_SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActiveNav(s.id)}
                  className={`block rounded-full px-3.5 py-2 text-sm transition ${
                    activeNav === s.id
                      ? "bg-soot font-medium text-pure-white"
                      : "font-normal text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
                  }`}
                >
                  {s.label}
                </a>
              ))}
            </div>
          </nav>

          {/* Right Sectioned Settings Cards */}
          <div className="space-y-6 lg:col-span-9">
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <SettingsSection
                id="landing-defaults"
                title="Default Landing Page & Webinar"
                description="Applied to the generic root page (domain.com/) and used as default template for new partners."
                footer={
                  <Button type="submit" loading={isSaving}>
                    {isSaving ? "Saving Settings..." : "Save Settings"}
                  </Button>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Brand / Academy Name" required>
                    <Input
                      required
                      value={settings.brandName}
                      onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                    />
                  </Field>

                  <Field label="Trust Line Tag">
                    <Input
                      value={settings.trustLine}
                      onChange={(e) => setSettings({ ...settings, trustLine: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Hero Headline" required>
                  <Input
                    required
                    value={settings.headline}
                    onChange={(e) => setSettings({ ...settings, headline: e.target.value })}
                  />
                </Field>

                <Field label="Hero Subheadline" required>
                  <Textarea
                    rows={2}
                    required
                    value={settings.subheadline}
                    onChange={(e) => setSettings({ ...settings, subheadline: e.target.value })}
                  />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Telegram Community Link (Optional)">
                    <Input
                      type="url"
                      value={settings.defaultTelegramLink}
                      onChange={(e) => setSettings({ ...settings, defaultTelegramLink: e.target.value })}
                    />
                  </Field>

                  <Field label="WhatsApp Community Link (Optional)">
                    <Input
                      type="url"
                      value={settings.defaultWhatsappLink || ""}
                      onChange={(e) => setSettings({ ...settings, defaultWhatsappLink: e.target.value })}
                    />
                  </Field>
                </div>

                <p className="text-xs text-mute">
                  Community links are shown to a visitor only after they submit the form, never elsewhere on the page.
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Root Page Brand Colour">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.primaryColor || DEFAULT_LANDING_ACCENT}
                        onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                        className="size-10 shrink-0 cursor-pointer rounded-lg border border-hairline bg-card p-0.5"
                        aria-label="Brand colour"
                      />
                      <Input
                        value={settings.primaryColor || ""}
                        placeholder="Original palette"
                        onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                      />
                      {settings.primaryColor && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSettings({ ...settings, primaryColor: "" })}
                        >
                          Reset
                        </Button>
                      )}
                    </div>
                  </Field>

                  <Field label="Logo (PNG, JPG, SVG, WebP · Max 2 MB)">
                    <div className="flex items-center gap-3">
                      {settings.logoUrl && (
                        <div className="relative size-11 shrink-0 rounded-xl border border-hairline bg-card p-1">
                          <img src={settings.logoUrl} alt="Logo preview" className="size-full object-contain" />
                          <button
                            type="button"
                            onClick={() => setSettings({ ...settings, logoUrl: "" })}
                            className="absolute -right-1.5 -top-1.5 rounded-full bg-down p-0.5 text-white"
                            aria-label="Remove logo"
                          >
                            <X className="size-3" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        disabled={uploadingLogo}
                        className="block w-full text-xs text-warm-gray file:mr-3 file:rounded-full file:border file:border-blue-edge/30 file:bg-blue-wash/60 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink-black hover:file:bg-blue-wash"
                      />
                    </div>
                    {uploadingLogo && <p className="mt-1 text-xs text-blue-edge">Uploading logo...</p>}
                  </Field>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-bg/60 p-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">Root page layout</p>
                    <p className="text-xs text-mute">Shuffle picks a new layout, copy, theme and section order for the root page.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="secondary" size="sm" onClick={() => handleShuffle(true)}>
                      Use original
                    </Button>
                    <Button
                      type="button"
                      variant="soft"
                      size="sm"
                      onClick={() => setShuffleOpen(true)}
                      icon={<Shuffle className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                    >
                      Shuffle page
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Default Mentor / Speaker Name">
                    <Input
                      value={settings.defaultMentorName}
                      onChange={(e) => setSettings({ ...settings, defaultMentorName: e.target.value })}
                    />
                  </Field>

                  <Field label="Default Zoom Link (Optional)">
                    <Input
                      type="url"
                      value={settings.defaultZoomLink || ""}
                      onChange={(e) => setSettings({ ...settings, defaultZoomLink: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Default Mentor Bio">
                  <Textarea
                    rows={3}
                    value={settings.defaultMentorBio}
                    onChange={(e) => setSettings({ ...settings, defaultMentorBio: e.target.value })}
                  />
                </Field>

                <Field label="Mandatory Risk Disclaimer">
                  <Textarea
                    rows={2}
                    value={settings.disclaimer}
                    onChange={(e) => setSettings({ ...settings, disclaimer: e.target.value })}
                    className="text-xs text-mute"
                  />
                </Field>
              </SettingsSection>

              <SettingsSection
                id="onboarding-telegram"
                title="Partner Onboarding & Telegram"
                description="Bynix & club onboarding actions and how broadcasts are personalised in partners' channels."
                footer={
                  <Button type="submit" loading={isSaving}>
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                }
              >
                <Field label="Bynix Club sign-up link">
                  <Input
                    type="url"
                    placeholder="https://…"
                    value={settings.bynixSignupUrl || ""}
                    onChange={(e) => setSettings({ ...settings, bynixSignupUrl: e.target.value })}
                  />
                </Field>
                <p className="text-xs text-mute">
                  Used by the &quot;Open Bynix account&quot; button unless a sub-admin above the partner has their own link (Bynix links page).
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Club account API URL (POST)">
                    <Input
                      type="url"
                      placeholder="https://api.example.com/club/accounts"
                      value={settings.clubAccountApiUrl || ""}
                      onChange={(e) => setSettings({ ...settings, clubAccountApiUrl: e.target.value })}
                    />
                  </Field>
                  <Field label="Club account API secret (optional)">
                    <Input
                      type="password"
                      autoComplete="off"
                      placeholder="Sent as Authorization: Bearer …"
                      value={settings.clubAccountApiSecret || ""}
                      onChange={(e) => setSettings({ ...settings, clubAccountApiSecret: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-3 rounded-xl border border-hairline bg-bg/50 p-4">
                  <p className="text-sm font-semibold text-ink">After the club account opens: app links</p>
                  <p className="text-xs text-mute">Each filled link shows as a button to the partner. Leave empty to hide.</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Install on Android">
                      <Input type="url" placeholder="https://play.google.com/…" value={settings.clubAppAndroidUrl || ""} onChange={(e) => setSettings({ ...settings, clubAppAndroidUrl: e.target.value })} />
                    </Field>
                    <Field label="Install on iOS">
                      <Input type="url" placeholder="https://apps.apple.com/…" value={settings.clubAppIosUrl || ""} onChange={(e) => setSettings({ ...settings, clubAppIosUrl: e.target.value })} />
                    </Field>
                    <Field label="Use on Web">
                      <Input type="url" placeholder="https://app.…" value={settings.clubAppWebUrl || ""} onChange={(e) => setSettings({ ...settings, clubAppWebUrl: e.target.value })} />
                    </Field>
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-hairline bg-bg/50 p-4">
                  <p className="text-sm font-semibold text-ink">Verify partner phone and email (otp.com)</p>
                  <p className="text-xs text-mute">
                    When on, a partner&apos;s phone / email is saved only after they enter the one-time code otp.com sends.
                  </p>
                  <div className="flex flex-wrap gap-6">
                    <Checkbox
                      checked={settings.partnerVerifyPhone === true}
                      onChange={(v) => setSettings({ ...settings, partnerVerifyPhone: v })}
                      label="Verify phone number"
                    />
                    <Checkbox
                      checked={settings.partnerVerifyEmail === true}
                      onChange={(v) => setSettings({ ...settings, partnerVerifyEmail: v })}
                      label="Verify email"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="otp.com API key">
                      <Input type="password" autoComplete="off" placeholder="Server key (Bearer)" value={settings.otpcomApiKey || ""} onChange={(e) => setSettings({ ...settings, otpcomApiKey: e.target.value })} />
                    </Field>
                    <Field label="otp.com API base (optional)">
                      <Input type="url" placeholder="https://api.otp.com/api/v1" value={settings.otpcomBaseUrl || ""} onChange={(e) => setSettings({ ...settings, otpcomBaseUrl: e.target.value })} />
                    </Field>
                  </div>
                  {(settings.partnerVerifyPhone || settings.partnerVerifyEmail) && !settings.otpcomApiKey && (
                    <p className="text-xs font-semibold text-warn">Add the otp.com API key, or partners won&apos;t receive codes.</p>
                  )}
                </div>

                <Field label="Names to replace with the partner's name">
                  <Textarea
                    rows={3}
                    value={namesText}
                    onChange={(e) => setNamesText(e.target.value)}
                    placeholder={"One per line, e.g.\nRahul Sir\nOneStock Team"}
                  />
                </Field>
                <p className="text-xs text-mute">
                  Any of these names in a broadcast is swapped for the partner&apos;s own name before posting. The default mentor name (
                  {settings.defaultMentorName}) is always replaced. Placeholders: <code className="font-mono">{"{name}"}</code>,{" "}
                  <code className="font-mono">{"{link}"}</code>, <code className="font-mono">{"{telegram}"}</code>.
                </p>
              </SettingsSection>
            </form>

            <form onSubmit={handleChangePassword}>
              <SettingsSection
                id="admin-security"
                title="Administrator Password"
                description="Update your administrator credentials used to log into /admin."
                footer={
                  <Button type="submit" loading={passwordSaving}>
                    {passwordSaving ? "Updating Password..." : "Update Password"}
                  </Button>
                }
              >
                <Field label="Current Password (Optional if initial login)">
                  <Input
                    type="password"
                    placeholder="••••••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="New Password (min 8 chars)" required>
                    <Input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </Field>

                  <Field label="Confirm New Password" required>
                    <Input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </Field>
                </div>
              </SettingsSection>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={shuffleOpen}
        title="Shuffle root page"
        description="Pick a brand new layout, copy, theme and section order for the root page? The current look will be replaced."
        confirmText="Shuffle"
        variant="primary"
        onConfirm={() => handleShuffle(false)}
        onCancel={() => setShuffleOpen(false)}
      />
    </div>
  );
}
