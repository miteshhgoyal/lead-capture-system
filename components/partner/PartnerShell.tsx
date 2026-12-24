"use client";

import { useRouter } from "next/navigation";
import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { type ReactNode } from "react";
import {
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  MessageCircle,
  Palette,
  Send,
  Users,
} from "lucide-react";
import { PortalShell, type PortalNavItem, type PortalNavSection } from "@/components/portal/PortalShell";

interface Props {
  partner: { name: string; slug: string; logoUrl?: string; logoStyle?: string; loginId?: string };
  /** AutoDM is enabled and visible to this partner. */
  autodm?: boolean;
  children: ReactNode;
}

/** Unified portal shell for Partner Portal & AutoDM module. */
export function PartnerShell({ partner, autodm = false, children }: Props) {
  const router = useRouter();

  const sections: PortalNavSection[] = [
    {
      title: "Overview",
      items: [
        { href: "/partner/portal", label: "Dashboard", Icon: LayoutDashboard, keywords: "overview onboarding metrics" },
        { href: "/partner/portal/leads", label: "My Leads", Icon: Users, keywords: "contacts signups export" },
        { href: "/partner/portal/revenue", label: "Revenue", Icon: IndianRupee, keywords: "earnings share payouts" },
      ],
    },
    {
      title: "Channels & Page",
      items: [
        ...(PARTNER_PAGE_EDITING
          ? [{ href: "/partner/portal/my-page", label: "My Page", Icon: Palette, keywords: "landing page branding logo" }]
          : []),
        { href: "/partner/portal/telegram", label: "Telegram", Icon: Send, keywords: "channel broadcasts style" },
        ...(autodm
          ? [{ href: "/autodm", label: "AutoDM", Icon: MessageCircle, keywords: "instagram automations dm" }]
          : []),
      ],
    },
  ];

  const footerItems: PortalNavItem[] = [
    { href: "/partner/portal/account", label: "Settings", Icon: KeyRound, keywords: "password contact referral" },
  ];

  const logout = async () => {
    try {
      await fetch("/api/partner/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    router.replace("/partner/login");
  };

  return (
    <PortalShell
      portalLabel="Partner"
      homeHref="/partner/portal"
      sections={sections}
      footerItems={footerItems}
      externalLink={{ href: `/${partner.slug}`, label: "My Public Page" }}
      user={{
        name: partner.name,
        subtitle: partner.loginId || `/${partner.slug}`,
        avatarUrl: partner.logoUrl,
        avatarPhoto: partner.logoStyle === "profile",
        settingsHref: "/partner/portal/account",
      }}
      onLogout={logout}
    >
      {children}
    </PortalShell>
  );
}
