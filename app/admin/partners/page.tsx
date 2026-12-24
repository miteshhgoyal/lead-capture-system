"use client";

import { LogoStylePicker } from "@/components/ui/LogoStylePicker";
import { PROFILE_IMAGE, type LogoStyle } from "@/lib/logo-style";
import { useEffect, useState, useTransition, useCallback, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  IndianRupee,
  Pencil,
  Percent,
  Plus,
  Shuffle,
  Trash2,
  UserCheck,
  Users,
  X,
  KeyRound,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  NativeSelect,
  PageHeader,
  Skeleton,
  StatTile,
  Switch,
  Textarea,
} from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { BulkPartnersDrawer } from "@/components/admin/BulkPartnersDrawer";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ResetPasswordModal } from "@/components/admin/ResetPasswordModal";
import { useToast } from "@/components/admin/Toast";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { slugify, isReservedSlug } from "@/lib/validation/partner";
import { DEFAULT_LANDING_ACCENT, getReadableTextColor } from "@/lib/theme-utils";
import { compactINR, formatINR } from "@/lib/format";
import { PhoneInput, isValidMobile } from "@/components/partner/ContactFields";
import { SectionControlsPanel } from "@/components/landing/pro/SectionControlsPanel";
import type { HeroMedia } from "@/lib/page-builder/image-heroes";
import type {
  ContentConfig,
  LayoutConfig,
  PartnerSocialLinks,
  SectionHistoryMap,
  SectionKey,
  ThemeConfig,
} from "@/lib/page-builder/types";

interface TestimonialInput {
  name: string;
  role?: string;
  quote: string;
}

const MAX_TESTIMONIALS = 6;

interface PartnerItem {
  _id: string;
  name: string;
  slug: string;
  email?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  bynixReferralLink?: string;
  onboarding?: { contact: boolean; phoneVerified?: boolean; emailVerified?: boolean; telegram: boolean; bynix: string; club: string; clubAccountId: string | null; clubError: string | null; leads: boolean };
  onboardingDone?: number;
  telegram?: { channels: number; primary: boolean; sent: number; lastSentAt: string | null };
  telegramLink: string;
  whatsappGroupLink?: string;
  zoomLink?: string;
  isActive: boolean;
  loginId?: string;
  sharePercent?: number;
  createdBy?: string;
  createdByAdminId?: string | null;
  createdByName?: string | null;
  tagline?: string;
  mentorBio?: string;
  logoUrl?: string;
  logoStyle?: LogoStyle;
  introVideoUrl?: string;
  socialLinks?: PartnerSocialLinks;
  testimonials?: TestimonialInput[];
  layoutConfig?: LayoutConfig | null;
  themeConfig?: ThemeConfig | null;
  originalLayoutConfig?: Partial<LayoutConfig> | null;
  sectionHistory?: SectionHistoryMap | null;
  lockedSections?: SectionKey[] | null;
  contentConfig?: ContentConfig | null;
  sectionOrder?: SectionKey[] | null;
  heroMedia?: HeroMedia | null;
  theme: {
    primaryColor: string;
  };
  leadsCount: number;
  last7Days?: number;
  last30Days?: number;
  joinedCount?: number;
  revenue?: number;
  payingCustomers?: number;
  shareValue?: number;
  createdAt: string;
}

export default function PartnersPage() {
  const { showToast } = useToast();
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [revenueAvailable, setRevenueAvailable] = useState(true);
  const [proEnabled, setProEnabled] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "leads" | "revenue" | "share">("newest");
  const [partnerSearch, setPartnerSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  // "all" | "self-signup" | "admin" | "by:<adminUserId>"
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [viewerRole, setViewerRole] = useState<string>("admin");
  const [creators, setCreators] = useState<{ id: string; name: string; role: string }[]>([]);
  const isSub = viewerRole === "subadmin";
  const [partnerPage, setPartnerPage] = useState(1);
  const [partnerPageSize, setPartnerPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PartnerItem | null>(null);
  const [regenTarget, setRegenTarget] = useState<PartnerItem | null>(null);
  const [resetTarget, setResetTarget] = useState<PartnerItem | null>(null);
  const [savedSuccessUrl, setSavedSuccessUrl] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugStatus, setSlugStatus] = useState<"idle" | "checking" | "available" | "unavailable">("idle");
  const [slugReason, setSlugReason] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [zoomLink, setZoomLink] = useState("");
  const [tagline, setTagline] = useState("");
  const [mentorBio, setMentorBio] = useState("");
  const [introVideoUrl, setIntroVideoUrl] = useState("");
  const [socialLinks, setSocialLinks] = useState<PartnerSocialLinks>({});
  const [testimonials, setTestimonials] = useState<TestimonialInput[]>([]);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoStyle, setLogoStyle] = useState<LogoStyle>("logo");
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_LANDING_ACCENT);
  const [isActive, setIsActive] = useState(true);
  const [sharePercent, setSharePercent] = useState("0");
  const [loginId, setLoginId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingLogin, setSavingLogin] = useState(false);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [isSaving, startSaving] = useTransition();

  const fetchPartners = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/partners");
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to load partners");
      }
      setPartners(json.partners);
      setRevenueAvailable(json.revenueAvailable !== false);
      setProEnabled(Boolean(json.proEnabled));
      setViewerRole(json.viewer?.role ?? "admin");
      setCreators(Array.isArray(json.creators) ? json.creators : []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load partners";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchPartners();
  }, [fetchPartners]);

  useEffect(() => {
    if (!drawerOpen) return;
    if (!slug) {
      setSlugStatus("idle");
      return;
    }

    if (isReservedSlug(slug)) {
      setSlugStatus("unavailable");
      setSlugReason("Slug is reserved by the system");
      return;
    }

    setSlugStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ slug });
        if (editingPartner?._id) query.set("currentId", editingPartner._id);
        const res = await fetch(`/api/admin/partners/check-slug?${query.toString()}`);
        const data = await res.json();
        if (data.available) {
          setSlugStatus("available");
          setSlugReason("");
        } else {
          setSlugStatus("unavailable");
          setSlugReason(data.reason || "Slug already taken");
        }
      } catch {
        setSlugStatus("idle");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [slug, drawerOpen, editingPartner]);

  const openCreateModal = () => {
    setEditingPartner(null);
    setName("");
    setSlug("");
    setSlugStatus("idle");
    setSlugReason("");
    setEmail("");
    setPhoneCountryCode("+91");
    setPhoneNumber("");
    setTelegramLink("");
    setWhatsappLink("");
    setZoomLink("");
    setTagline("");
    setMentorBio("");
    setIntroVideoUrl("");
    setSocialLinks({});
    setTestimonials([]);
    setLogoUrl("");
    setLogoStyle("logo");
    setPrimaryColor(DEFAULT_LANDING_ACCENT);
    setSharePercent("0");
    setIsActive(true);
    setDrawerOpen(true);
  };

  const openEditModal = (partner: PartnerItem) => {
    setEditingPartner(partner);
    setName(partner.name);
    setSlug(partner.slug);
    setSlugStatus("available");
    setSlugReason("");
    setEmail(partner.email || "");
    setPhoneCountryCode(partner.phoneCountryCode || "+91");
    setPhoneNumber(partner.phoneNumber || "");
    setTelegramLink(partner.telegramLink || "");
    setWhatsappLink(partner.whatsappGroupLink || "");
    setZoomLink(partner.zoomLink || "");
    setTagline(partner.tagline || "");
    setMentorBio(partner.mentorBio || "");
    setIntroVideoUrl(partner.introVideoUrl || "");
    setSocialLinks(partner.socialLinks ?? {});
    setTestimonials(partner.testimonials ?? []);
    setLogoUrl(partner.logoUrl || "");
    setLogoStyle(partner.logoStyle ?? "logo");
    setPrimaryColor(partner.theme?.primaryColor || DEFAULT_LANDING_ACCENT);
    setIsActive(partner.isActive);
    setSharePercent(String(partner.sharePercent ?? 0));
    setLoginId(partner.loginId || "");
    setNewPassword("");
    setDrawerOpen(true);
  };

  // Bulk-imported partners can be edited before their Telegram link is known.
  const telegramRequired = !editingPartner || Boolean(editingPartner.telegramLink);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingPartner) {
      setSlug(slugify(val));
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("File size exceeds 2 MB limit", "error");
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        setLogoUrl(data.url);
        showToast("Logo uploaded successfully", "success");
      } else {
        showToast(data.error || "Logo upload failed", "error");
      }
    } catch {
      showToast("Network error uploading logo", "error");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleToggleActive = async (partner: PartnerItem) => {
    try {
      const res = await fetch(`/api/admin/partners/${partner._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !partner.isActive }),
      });
      if (res.ok) {
        setPartners((prev) =>
          prev.map((p) => (p._id === partner._id ? { ...p, isActive: !p.isActive } : p))
        );
        showToast(`Partner is now ${!partner.isActive ? "Active" : "Inactive"}`, "success");
      }
    } catch {
      showToast("Failed to toggle status", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/partners/${deleteTarget._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPartners((prev) => prev.filter((p) => p._id !== deleteTarget._id));
        showToast("Partner deleted successfully", "success");
      } else {
        showToast("Failed to delete partner", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleRegenerate = async () => {
    if (!regenTarget) return;
    try {
      const res = await fetch(`/api/admin/partners/${regenTarget._id}/regenerate`, { method: "POST" });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(`New page generated for ${regenTarget.name}`, "success");
      } else {
        showToast(json.error || "Failed to regenerate page", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setRegenTarget(null);
    }
  };

  const handleSaveLogin = async () => {
    if (!editingPartner) return;
    setSavingLogin(true);
    try {
      const res = await fetch(`/api/admin/partners/${editingPartner._id}/credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: loginId.trim(), password: newPassword || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; loginId?: string };
      if (res.ok && data.ok) {
        showToast(newPassword ? "Portal login and password saved" : "Portal login saved", "success");
        setNewPassword("");
        setEditingPartner({ ...editingPartner, loginId: data.loginId ?? editingPartner.loginId });
        await fetchPartners();
      } else {
        showToast(data.error || "Failed to save login", "error");
      }
    } catch {
      showToast("Network error while saving login", "error");
    } finally {
      setSavingLogin(false);
    }
  };

  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (slugStatus === "unavailable") {
      showToast(slugReason || "Please choose a valid slug", "error");
      return;
    }
    if (!isValidMobile(phoneCountryCode, phoneNumber)) {
      showToast("Enter a valid mobile number (India: 10 digits starting with 6-9).", "error");
      return;
    }

    startSaving(async () => {
      try {
        const payload = {
          name: name.trim(),
          slug: slug.toLowerCase().trim(),
          email: email.trim(),
          phoneCountryCode,
          phoneNumber: phoneNumber.trim(),
          telegramLink: telegramLink.trim(),
          whatsappGroupLink: whatsappLink.trim(),
          zoomLink: zoomLink.trim(),
          tagline: tagline.trim(),
          mentorBio: mentorBio.trim(),
          introVideoUrl: introVideoUrl.trim(),
          socialLinks,
          testimonials: testimonials
            .map((t) => ({ name: t.name.trim(), role: t.role?.trim() || undefined, quote: t.quote.trim() }))
            .filter((t) => t.name && t.quote),
          logoUrl: logoUrl.trim(),
          logoStyle,
          isActive,
          sharePercent: Math.min(100, Math.max(0, Number(sharePercent) || 0)),
          theme: { primaryColor },
        };

        const isEdit = !!editingPartner;
        const url = isEdit
          ? `/api/admin/partners/${editingPartner._id}`
          : "/api/admin/partners";
        const method = isEdit ? "PATCH" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (res.ok && data.ok) {
          showToast(
            isEdit ? "Partner updated successfully!" : "Partner created successfully!",
            "success"
          );
          setDrawerOpen(false);
          await fetchPartners();

          const origin = window.location.origin;
          setSavedSuccessUrl(`${origin}/${data.partner.slug}`);
        } else {
          showToast(data.error || "Failed to save partner", "error");
        }
      } catch {
        showToast("Network error while saving", "error");
      }
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast("URL copied to clipboard!", "success");
  };

  const getLiveUrl = (partner: PartnerItem) =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/${partner.slug}`;

  const q = partnerSearch.trim().toLowerCase();
  const filteredPartners = partners.filter((p) => {
    if (statusFilter === "active" && !p.isActive) return false;
    if (statusFilter === "inactive" && p.isActive) return false;
    if (sourceFilter === "self-signup" && p.createdBy !== "self-signup") return false;
    if (sourceFilter === "admin" && (p.createdBy === "self-signup" || Boolean(p.createdByName))) return false;
    if (sourceFilter.startsWith("by:") && p.createdByAdminId !== sourceFilter.slice(3)) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.email ?? "").toLowerCase().includes(q) ||
      (p.loginId ?? "").toLowerCase().includes(q)
    );
  });

  const partnerFilters: UnifiedFilterDef[] = [
    {
      kind: "select",
      key: "status",
      label: "Status",
      emptyValue: "all",
      emptyLabel: "All partners",
      value: statusFilter,
      onChange: (v) => {
        setStatusFilter(v as typeof statusFilter);
        setPartnerPage(1);
      },
      options: [
        { value: "active", label: "Active" },
        { value: "inactive", label: "Inactive" },
      ],
    },
    {
      kind: "select",
      key: "source",
      label: "Created via",
      emptyValue: "all",
      emptyLabel: "All sources",
      value: sourceFilter,
      onChange: (v) => {
        setSourceFilter(v);
        setPartnerPage(1);
      },
      options: [
        { value: "self-signup", label: "Self sign-up" },
        { value: "admin", label: "Added by admin" },
        ...creators.map((c) => ({ value: `by:${c.id}`, label: `By ${c.name}`, sublabel: "sub-admin" })),
      ],
    },
  ];
  // Sub-admins only ever see their own partners, so the source filter is noise for them.
  const visibleFilters = isSub ? partnerFilters.filter((f) => f.key !== "source") : partnerFilters;

  const sorted = [...filteredPartners].sort((a, b) => {
    if (sortBy === "leads") return b.leadsCount - a.leadsCount;
    if (sortBy === "revenue") return (b.revenue ?? 0) - (a.revenue ?? 0);
    if (sortBy === "share") return (b.shareValue ?? 0) - (a.shareValue ?? 0);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const pagedPartners = sorted.slice((partnerPage - 1) * partnerPageSize, partnerPage * partnerPageSize);

  const partnerColumns: Column<PartnerItem>[] = [
    {
      key: "name",
      header: "Partner",
      render: (partner) => {
        const liveUrl = getLiveUrl(partner);
        return (
          <div className="flex items-center gap-3 whitespace-nowrap">
            {renderAvatar(partner)}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-medium text-ink-black">{partner.name}</span>
                {!partner.telegramLink && (
                  <Badge variant="warn" className="shrink-0 whitespace-nowrap">
                    No Telegram
                  </Badge>
                )}
                {partner.createdBy === "self-signup" && (
                  <Badge variant="accent" className="shrink-0 whitespace-nowrap">
                    Self sign-up
                  </Badge>
                )}
                {!isSub && partner.createdByName && (
                  <Badge variant="info" className="shrink-0 whitespace-nowrap">
                    By {partner.createdByName}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-warm-gray">
                <span className="font-mono">/{partner.slug}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(liveUrl)}
                  title="Copy full URL"
                  aria-label="Copy full URL"
                  className="rounded p-0.5 text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
                >
                  <Copy className="size-3" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <span className="text-ash-gray">· {new Date(partner.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "leadsCount",
      header: "Leads",
      numeric: true,
      render: (partner) => (
        <div className="whitespace-nowrap">
          <div className="text-sm font-medium text-ink-black tabular-nums">{partner.leadsCount.toLocaleString()}</div>
          <div className="text-xs text-warm-gray tabular-nums">
            {(partner.last7Days ?? 0).toLocaleString()} / 7d · {(partner.last30Days ?? 0).toLocaleString()} / 30d
          </div>
        </div>
      ),
    },
    {
      key: "joinedCount",
      header: "Joined",
      numeric: true,
      render: (partner) => {
        const conv = partner.leadsCount > 0 ? Math.round(((partner.joinedCount ?? 0) / partner.leadsCount) * 100) : 0;
        return (
          <div className="whitespace-nowrap tabular-nums">
            <span className="font-medium text-up">{(partner.joinedCount ?? 0).toLocaleString()}</span>
            <span className="ml-1 text-xs text-warm-gray">({conv}%)</span>
          </div>
        );
      },
    },
    {
      key: "onboarding",
      header: "Onboarding",
      sortable: false,
      render: (partner) => renderOnboarding(partner, true),
    },
    {
      key: "revenue",
      header: "Revenue",
      numeric: true,
      render: (partner) => (
        <div className="whitespace-nowrap">
          <div className="font-medium tabular-nums text-ink-black">{money(partner.revenue)}</div>
          {revenueAvailable && (partner.payingCustomers ?? 0) > 0 && (
            <div className="text-xs text-warm-gray tabular-nums">{partner.payingCustomers} paying</div>
          )}
          <a
            href={`/admin/partners/${partner._id}/revenue`}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-medium text-blue-edge hover:underline"
          >
            Details →
          </a>
        </div>
      ),
    },
    {
      key: "sharePercent",
      header: "Share %",
      numeric: true,
      render: (partner) => (
        <button
          type="button"
          onClick={() => openEditModal(partner)}
          title="Edit share"
          className="rounded-[6px] px-2 py-1 text-sm font-medium tabular-nums text-ink-black hover:bg-stone-canvas"
        >
          {partner.sharePercent ?? 0}%
        </button>
      ),
    },
    {
      key: "shareValue",
      header: "Share value",
      numeric: true,
      render: (partner) => <span className="font-medium tabular-nums text-up">{money(partner.shareValue)}</span>,
    },
    {
      key: "isActive",
      header: "Status",
      render: (partner) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Switch
            checked={partner.isActive}
            onChange={() => handleToggleActive(partner)}
            ariaLabel={`${partner.name} active`}
          />
          <span className="text-xs font-normal text-warm-gray">
            {partner.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      sortable: false,
      render: (partner) => renderActions(partner),
    },
  ];

  const totals = partners.reduce(
    (t, p) => ({
      leads: t.leads + p.leadsCount,
      revenue: t.revenue + (p.revenue ?? 0),
      share: t.share + (p.shareValue ?? 0),
      active: t.active + (p.isActive ? 1 : 0),
    }),
    { leads: 0, revenue: 0, share: 0, active: 0 }
  );
  const money = (n: number | undefined) => (revenueAvailable ? formatINR(n ?? 0) : "–");

  const renderAvatar = (partner: PartnerItem): ReactNode =>
    partner.logoUrl ? (
      <img
        src={partner.logoUrl}
        alt={partner.name}
        className={partner.logoStyle === "profile" ? `size-9 border border-stone-border ${PROFILE_IMAGE}` : "size-9 shrink-0 rounded-[6px] border border-stone-border bg-pure-white object-contain p-0.5"}
      />
    ) : (
      <div
        style={{ backgroundColor: partner.theme?.primaryColor || "#1c1917" }}
        className="flex size-9 shrink-0 items-center justify-center rounded-[6px] text-xs font-medium text-pure-white"
      >
        {partner.name.slice(0, 2).toUpperCase()}
      </div>
    );

  const renderOnboarding = (partner: PartnerItem, singleLine = false): ReactNode => {
    const o = partner.onboarding;
    if (!o) return null;
    const chip = (ok: boolean, label: string, title: string, warn = false) => (
      <span title={title} className="shrink-0">
        <Badge
          variant={ok ? "up" : warn ? "warn" : "mute"}
          className="shrink-0 whitespace-nowrap px-2 py-0.5 text-[11px]"
        >
          {ok && <Check className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />}
          {label}
        </Badge>
      </span>
    );
    const t = partner.telegram;
    return (
      <div className={singleLine ? "space-y-1 whitespace-nowrap" : "space-y-1.5"}>
        <div className={singleLine ? "flex flex-nowrap items-center gap-1 whitespace-nowrap" : "flex flex-wrap gap-1"}>
          {chip(
            o.contact,
            "Contact",
            `Phone ${o.phoneVerified ? "verified" : "not verified"} · Email ${o.emailVerified ? "verified" : "not verified"}${o.contact ? "" : " · step not complete"}`
          )}
          {chip(o.telegram, "Channel", o.telegram ? `Landing page channel connected (${t?.channels ?? 0} total)` : "Landing page channel not connected")}
          {chip(o.bynix === "opened", "Bynix", `Bynix: ${o.bynix.replace("_", " ")}`, o.bynix === "redirected")}
          {chip(
            o.club === "opened",
            "Club",
            o.club === "opened" ? `Club account opened${o.clubAccountId ? ` (ID ${o.clubAccountId})` : ""}` : o.clubError ? `Club: ${o.clubError}` : `Club: ${o.club.replace("_", " ")}`,
            o.club === "pending" || o.club === "failed"
          )}
          {chip(o.leads, "Leads", o.leads ? "Has leads" : "No leads yet")}
        </div>
        {t && t.channels > 0 && (
          <div className="text-xs text-warm-gray">
            {t.channels} channel{t.channels === 1 ? "" : "s"} · {t.sent} sent{t.lastSentAt ? ` · last ${new Date(t.lastSentAt).toLocaleDateString()}` : ""}
          </div>
        )}
      </div>
    );
  };

  const renderActions = (partner: PartnerItem): ReactNode => (
    <div className="flex flex-nowrap items-center justify-end gap-1 whitespace-nowrap">
      <a
        href={`/${partner.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
        title="Open live partner page"
        aria-label="Open live partner page"
      >
        <ExternalLink className="size-4" strokeWidth={1.35} aria-hidden="true" />
      </a>

      <a
        href={`/admin/leads?partnerSlug=${partner.slug}`}
        className="inline-flex h-8 items-center rounded-full px-2.5 text-xs font-medium text-blue-edge transition hover:bg-blue-wash/50"
        title="View this partner's leads"
      >
        Leads
      </a>

      <button
        type="button"
        onClick={() => openEditModal(partner)}
        className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
        title="Edit partner"
        aria-label="Edit partner"
      >
        <Pencil className="size-4" strokeWidth={1.35} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setResetTarget(partner)}
        className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
        title="Reset portal password"
        aria-label={`Reset portal password for ${partner.name}`}
      >
        <KeyRound className="size-4" strokeWidth={1.35} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setRegenTarget(partner)}
        className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
        title="Regenerate page layout"
        aria-label={`Regenerate page for ${partner.name}`}
      >
        <Shuffle className="size-4" strokeWidth={1.35} aria-hidden="true" />
      </button>

      {!isSub && (
      <button
        type="button"
        onClick={() => setDeleteTarget(partner)}
        className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
        title="Delete partner"
        aria-label="Delete partner"
      >
        <Trash2 className="size-4" strokeWidth={1.35} aria-hidden="true" />
      </button>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Partner"
        highlight="Directory"
        description="Every partner in one place: pages, leads, revenue from their leads, and the business share you pay them."
      >
        <Button
          variant="secondary"
          onClick={() => setBulkOpen(true)}
          icon={<Upload className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        >
          Bulk Add
        </Button>
        <Button
          onClick={openCreateModal}
          icon={<Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        >
          Add New Partner
        </Button>
      </PageHeader>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Partners"
          value={partners.length.toLocaleString()}
          subtext={`${totals.active} active`}
          icon={<UserCheck className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Leads via partners"
          value={totals.leads.toLocaleString()}
          icon={<Users className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Revenue from partner leads"
          value={revenueAvailable ? compactINR(totals.revenue) : "–"}
          subtext={revenueAvailable ? formatINR(totals.revenue) : "Sales DB not connected"}
          icon={<IndianRupee className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
        <StatTile
          label="Partner share (total)"
          value={revenueAvailable ? compactINR(totals.share) : "–"}
          subtext={revenueAvailable ? formatINR(totals.share) : undefined}
          icon={<Percent className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        />
      </div>

      {/* Mobile Sort bar */}
      <div className="flex items-center justify-end gap-2 md:hidden">
        <span className="text-xs font-medium text-warm-gray">Sort by</span>
        <NativeSelect
          aria-label="Sort partners"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as typeof sortBy);
            setPartnerPage(1);
          }}
          className="h-9 w-44 text-xs"
        >
          <option value="newest">Newest</option>
          <option value="leads">Most leads</option>
          <option value="revenue">Most revenue</option>
          <option value="share">Highest share value</option>
        </NativeSelect>
      </div>

      {/* Success Live URL Banner */}
      {savedSuccessUrl && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-[10px] border border-blue-edge/35 bg-blue-wash/35 p-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-blue-edge/30 bg-pure-white text-blue-signal">
              <Check className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h4 className="font-display text-[18px] font-normal text-ink-black">Partner Page is LIVE Instantly!</h4>
              <p className="mt-0.5 break-all font-mono text-xs text-warm-gray">{savedSuccessUrl}</p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => copyToClipboard(savedSuccessUrl)}
              className="flex-1 sm:flex-none"
              icon={<Copy className="size-3.5" strokeWidth={1.35} aria-hidden="true" />}
            >
              Copy URL
            </Button>
            <a
              href={savedSuccessUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-blue-edge bg-blue-signal px-4 text-xs font-medium text-pure-white transition hover:bg-blue-edge sm:flex-none"
            >
              Open Page <ExternalLink className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setSavedSuccessUrl(null)}
              className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray hover:bg-pure-white hover:text-ink-black"
              aria-label="Dismiss"
            >
              <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchPartners()} />
        ) : partners.length === 0 ? (
          <EmptyState
            title="No partners yet"
            description="Create your first partner to launch their dedicated landing page."
            icon={<UserCheck className="size-5" strokeWidth={1.5} aria-hidden="true" />}
            action={<Button size="sm" onClick={openCreateModal}>Add New Partner</Button>}
          />
        ) : (
          sorted.map((partner) => {
            const liveUrl = getLiveUrl(partner);
            return (
              <Card key={partner._id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {renderAvatar(partner)}
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-ink">{partner.name}</div>
                      <div className="truncate font-mono text-xs text-mute">/{partner.slug}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-medium text-mute">
                      {partner.isActive ? "Active" : "Inactive"}
                    </span>
                    <Switch
                      checked={partner.isActive}
                      onChange={() => handleToggleActive(partner)}
                      ariaLabel={`${partner.name} active`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-mute">
                  <Badge variant="accent">{partner.leadsCount.toLocaleString()} leads</Badge>
                  {partner.telegramLink ? (
                    <a
                      href={partner.telegramLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-edge hover:underline"
                    >
                      Telegram ↗
                    </a>
                  ) : (
                    <Badge variant="warn">No Telegram</Badge>
                  )}
                  <span>{new Date(partner.createdAt).toLocaleDateString()}</span>
                </div>

                <div>{renderOnboarding(partner)}</div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[6px] border border-stone-border bg-stone-canvas p-2.5">
                    <div className="text-sm font-medium text-ink-black tabular-nums">{money(partner.revenue)}</div>
                    <a
                      href={`/admin/partners/${partner._id}/revenue`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[11px] font-medium text-blue-edge hover:underline"
                    >
                      Details →
                    </a>
                  </div>
                  <div className="rounded-[6px] border border-stone-border bg-stone-canvas p-2.5">
                    <div className="text-sm font-medium text-ink-black tabular-nums">{partner.sharePercent ?? 0}%</div>
                    <div className="text-[11px] text-warm-gray">Share</div>
                  </div>
                  <div className="rounded-[6px] border border-stone-border bg-stone-canvas p-2.5">
                    <div className="text-sm font-medium text-up tabular-nums">{money(partner.shareValue)}</div>
                    <div className="text-[11px] text-warm-gray">Share value</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-hairline pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyToClipboard(liveUrl)}
                    icon={<Copy className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                  >
                    Copy URL
                  </Button>
                  {renderActions(partner)}
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block">
        <DataTable<PartnerItem>
          columns={partnerColumns}
          data={pagedPartners}
          total={sorted.length}
          page={partnerPage}
          pageSize={partnerPageSize}
          loading={loading}
          error={error}
          onRetry={() => void fetchPartners()}
          getRowId={(p) => p._id}
          onPageChange={setPartnerPage}
          onPageSizeChange={(n) => {
            setPartnerPageSize(n);
            setPartnerPage(1);
          }}
          search={partnerSearch}
          onSearchChange={(val) => {
            setPartnerSearch(val);
            setPartnerPage(1);
          }}
          searchPlaceholder="Search partner name, slug or email…"
          tools={
            <NativeSelect
              aria-label="Sort partners"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setPartnerPage(1);
              }}
              className="h-9 w-44 text-xs"
            >
              <option value="newest">Sort: Newest</option>
              <option value="leads">Sort: Most leads</option>
              <option value="revenue">Sort: Most revenue</option>
              <option value="share">Sort: Highest share</option>
            </NativeSelect>
          }
          toolbar={
            <UnifiedFilterBar
              filters={visibleFilters}
              onClearAll={() => {
                setStatusFilter("all");
                setSourceFilter("all");
                setPartnerPage(1);
              }}
            />
          }
          emptyMessage={
            partnerSearch || statusFilter !== "all" || sourceFilter !== "all"
              ? "No partners match your filters."
              : 'Click "+ Add New Partner" to launch your first partner.'
          }
        />
      </div>

      {/* Create / Edit Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingPartner ? `Edit Partner: ${editingPartner.name}` : "Create New Partner"}
      >
        <form onSubmit={handleSavePartner} className="space-y-5">
          <Field label="Partner / Mentor Name" required>
            <Input
              required
              placeholder="e.g. Aman Singh"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
            />
          </Field>

          <div>
            <Field label="Custom Slug" required>
              <Input
                required
                placeholder="aman-singh"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
              />
            </Field>
            <div className="mt-1.5 min-h-4 text-xs font-semibold">
              {slugStatus === "checking" && <span className="animate-pulse text-mute">Checking...</span>}
              {slugStatus === "available" && (
                <span className="inline-flex items-center gap-1 text-up">
                  <Check className="size-3.5" strokeWidth={2} aria-hidden="true" /> Available
                </span>
              )}
              {slugStatus === "unavailable" && (
                <span className="inline-flex items-start gap-1 text-down">
                  <X className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" /> <span>{slugReason}</span>
                </span>
              )}
            </div>
            <p className="mt-1 break-all font-mono text-xs text-mute">
              Live URL: domain.com/{slug || "slug"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Official Phone Number" required>
              <PhoneInput code={phoneCountryCode} number={phoneNumber} onCode={setPhoneCountryCode} onNumber={setPhoneNumber} required />
            </Field>
            <Field label="Official Email" required>
              <Input
                required
                type="email"
                placeholder="partner@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>

          {editingPartner?.onboarding?.club === "opened" && (
            <p className="-mt-2 text-xs text-mute">
              This partner&apos;s club account is open. Changing the phone or email moves their club login to the new details and signs out the old number.
            </p>
          )}
          {editingPartner?.bynixReferralLink && (
            <p className="-mt-2 break-all text-xs text-mute">
              Bynix referral link (set by partner): <span className="font-mono">{editingPartner.bynixReferralLink}</span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Telegram Channel Link" required={telegramRequired} hint="Channel, not group">
              <Input
                required={telegramRequired}
                type="url"
                placeholder="https://t.me/amansidhu"
                value={telegramLink}
                onChange={(e) => setTelegramLink(e.target.value)}
              />
            </Field>

            <Field label="WhatsApp Community Link" hint="Optional">
              <Input
                type="url"
                placeholder="https://chat.whatsapp.com/..."
                value={whatsappLink}
                onChange={(e) => setWhatsappLink(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Custom Hero Headline / Tagline" hint="Optional">
            <Input
              placeholder="e.g. Master High-Probability Price Action With Aman"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </Field>

          <Field label="Mentor Bio" hint="Optional">
            <Textarea
              rows={3}
              placeholder="Short bio or credentials displayed in the 'About Mentor' section..."
              value={mentorBio}
              onChange={(e) => setMentorBio(e.target.value)}
            />
          </Field>

          <Field
            label="Intro Video URL"
            hint="Optional · YouTube, Vimeo, or Cloudinary MP4 URL only"
          >
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={introVideoUrl}
              onChange={(e) => setIntroVideoUrl(e.target.value)}
              maxLength={500}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="YouTube URL" hint="Optional">
              <Input
                type="url"
                placeholder="https://youtube.com/@..."
                value={socialLinks.youtube ?? ""}
                onChange={(e) => setSocialLinks((prev) => ({ ...prev, youtube: e.target.value }))}
              />
            </Field>
            <Field label="Instagram URL" hint="Optional">
              <Input
                type="url"
                placeholder="https://instagram.com/..."
                value={socialLinks.instagram ?? ""}
                onChange={(e) => setSocialLinks((prev) => ({ ...prev, instagram: e.target.value }))}
              />
            </Field>
            <Field label="X / Twitter URL" hint="Optional">
              <Input
                type="url"
                placeholder="https://x.com/..."
                value={socialLinks.twitter ?? ""}
                onChange={(e) => setSocialLinks((prev) => ({ ...prev, twitter: e.target.value }))}
              />
            </Field>
            <Field label="Website URL" hint="Optional">
              <Input
                type="url"
                placeholder="https://..."
                value={socialLinks.website ?? ""}
                onChange={(e) => setSocialLinks((prev) => ({ ...prev, website: e.target.value }))}
              />
            </Field>
          </div>

          <div className="space-y-3 rounded-xl border border-hairline bg-bg/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-ink">Student Testimonials</h4>
                <p className="text-xs text-mute">
                  Only add real feedback you have permission to publish. Hidden while empty.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                disabled={testimonials.length >= MAX_TESTIMONIALS}
                onClick={() => setTestimonials((prev) => [...prev, { name: "", role: "", quote: "" }])}
                icon={<Plus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
              >
                Add
              </Button>
            </div>
            {testimonials.map((t, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-hairline bg-card p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Name"
                    value={t.name}
                    maxLength={80}
                    onChange={(e) => setTestimonials((prev) => prev.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  />
                  <Input
                    placeholder="Role or city (optional)"
                    value={t.role ?? ""}
                    maxLength={80}
                    onChange={(e) => setTestimonials((prev) => prev.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))}
                  />
                </div>
                <Textarea
                  rows={2}
                  placeholder="What they said"
                  value={t.quote}
                  maxLength={400}
                  onChange={(e) => setTestimonials((prev) => prev.map((x, j) => (j === i ? { ...x, quote: e.target.value } : x)))}
                />
                <button
                  type="button"
                  onClick={() => setTestimonials((prev) => prev.filter((_, j) => j !== i))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-down hover:underline"
                >
                  <Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> Remove
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-ink">
              Logo or profile picture (PNG, JPG, SVG, WebP · Max 2 MB)
            </label>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <div className={`relative size-14 shrink-0 border border-hairline bg-card ${logoStyle === "profile" ? "rounded-full" : "rounded-xl p-1"}`}>
                  <img src={logoUrl} alt="Logo preview" className={`size-full ${logoStyle === "profile" ? PROFILE_IMAGE : "object-contain"}`} />
                  <button
                    type="button"
                    onClick={() => setLogoUrl("")}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-down p-0.5 text-white"
                    aria-label="Remove logo"
                  >
                    <X className="size-3" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-hairline-strong bg-bg text-xs text-mute">
                  None
                </div>
              )}

              <div className="min-w-0 flex-1">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                  className="block w-full text-xs text-warm-gray file:mr-3 file:rounded-full file:border file:border-blue-edge/30 file:bg-blue-wash/60 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink-black hover:file:bg-blue-wash"
                />
                {uploadingLogo && <p className="mt-1 text-xs text-blue-edge">Uploading logo...</p>}
              </div>
            </div>
            <LogoStylePicker value={logoStyle} onChange={setLogoStyle} />
          </div>

          <div className="space-y-3 rounded-[10px] border border-stone-border bg-stone-canvas p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-ink-black">Partner Landing Color</h4>
              <span className="text-xs text-warm-gray">Single colour</span>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="size-9 shrink-0 cursor-pointer rounded-[6px] border border-stone-border bg-pure-white p-0.5"
                aria-label="Brand color"
              />
              <Input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 min-[420px]:grid-cols-2">
              <div className="portal-card rounded-xl border border-stone-border bg-pure-white p-3">
                <span className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-warm-gray">Light Preview</span>
                <div
                  style={{ backgroundColor: primaryColor, color: getReadableTextColor(primaryColor) }}
                  className="rounded-full px-3 py-1.5 text-center text-xs font-medium"
                >
                  Get Free Pass <ArrowRight className="ml-1 inline size-3" aria-hidden="true" />
                </div>
              </div>
              <div className="rounded-[10px] border border-stone-muted bg-soot p-3">
                <span className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-pure-white/70">Dark Preview</span>
                <div
                  style={{ backgroundColor: primaryColor, color: getReadableTextColor(primaryColor) }}
                  className="rounded-full px-3 py-1.5 text-center text-xs font-medium"
                >
                  Get Free Pass <ArrowRight className="ml-1 inline size-3" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          {!isSub && (
          <div className="rounded-xl border border-hairline bg-card p-4">
            <Field label="Business share %" hint="Only admins can change it">
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                inputMode="decimal"
                value={sharePercent}
                onChange={(e) => setSharePercent(e.target.value)}
                placeholder="0"
              />
            </Field>
          </div>
          )}

          {editingPartner && (
            <div className="space-y-3 rounded-xl border border-hairline bg-card p-4">
              <div>
                <span className="block text-sm font-semibold text-ink">Partner Portal Login</span>
                <span className="text-xs text-mute">
                  Set or reset the ID and password this partner uses at /partner/login.
                </span>
              </div>
              <Field label="Login ID">
                <Input value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="off" placeholder="partner@email.com" />
              </Field>
              <Field label={editingPartner.loginId ? "New password (leave empty to keep)" : "Password"} hint="At least 8 characters">
                <Input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="off" placeholder="••••••••" />
              </Field>
              <Button type="button" variant="secondary" size="sm" disabled={savingLogin || loginId.trim().length < 3} loading={savingLogin} onClick={handleSaveLogin}>
                Save login
              </Button>
            </div>
          )}

          <div className="rounded-xl border border-hairline bg-card p-4">
            <Switch
              label="Partner Page Active"
              description="When inactive, the public page returns 404 and the partner cannot sign in."
              checked={isActive}
              onChange={setIsActive}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-hairline pt-4">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSaving} disabled={slugStatus === "unavailable"}>
              {editingPartner ? "Update Partner" : "Create Partner"}
            </Button>
          </div>
        </form>

        {editingPartner && (proEnabled || editingPartner.themeConfig?.styleId) && (
          <div className="mt-6">
            <SectionControlsPanel
              key={editingPartner._id}
              mode="admin"
              partnerId={editingPartner._id}
              partnerName={name || editingPartner.name}
              partnerSlug={slug || editingPartner.slug}
              partnerTagline={tagline}
              partnerBio={mentorBio}
              heroMedia={editingPartner.heroMedia}
              primaryColor={primaryColor}
              testimonials={testimonials}
              contentConfig={editingPartner.contentConfig}
              sectionOrder={editingPartner.sectionOrder}
              layoutConfig={editingPartner.layoutConfig}
              themeConfig={editingPartner.themeConfig}
              originalLayoutConfig={editingPartner.originalLayoutConfig}
              sectionHistory={editingPartner.sectionHistory}
              lockedSections={editingPartner.lockedSections}
              onUpdated={() => {
                void fetchPartners();
              }}
            />
          </div>
        )}
      </Drawer>

      <BulkPartnersDrawer isOpen={bulkOpen} onClose={() => setBulkOpen(false)} onCreated={() => void fetchPartners()} />

      <ResetPasswordModal
        isOpen={resetTarget !== null}
        who={resetTarget?.name ?? ""}
        initialLoginId={resetTarget?.loginId || resetTarget?.email || ""}
        editableLoginId
        loginUrl={`${typeof window !== "undefined" ? window.location.origin : ""}/partner/login`}
        onClose={() => setResetTarget(null)}
        onSubmit={async ({ loginId: id, password }) => {
          if (!resetTarget) return "No partner selected";
          const res = await fetch(`/api/admin/partners/${resetTarget._id}/credentials`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId: id, password }),
          });
          const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
          if (!res.ok || !data.ok) return data.error || `Could not reset the password (${res.status}).`;
          void fetchPartners();
          return null;
        }}
      />

      <ConfirmDialog
        isOpen={!!regenTarget}
        title="Regenerate Page"
        description={`Pick a brand new layout, copy, theme and section order for "${regenTarget?.name}"? The current look will be replaced.`}
        confirmText="Regenerate"
        variant="primary"
        onConfirm={handleRegenerate}
        onCancel={() => setRegenTarget(null)}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Partner"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Historical leads tagged with this partner will retain their snapshot.`}
        confirmText="Delete Partner"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
