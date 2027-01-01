"use client";

import { useRouter } from "next/navigation";
import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";
import { clearApiCache } from "@/lib/use-api";
import { type ReactNode } from "react";
import {
  IndianRupee,
  KeyRound,
  LayoutDashboard,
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
export function PartnerShell({ partner, children }: Props) {
  const router = useRouter();

  // AutoDM has no sidebar entry; its pages and admin controls are unchanged.
  const sections: PortalNavSection[] = [
    { title: "", items: [{ href: "/partner/portal", label: "Dashboard", Icon: LayoutDashboard, keywords: "overview onboarding metrics" }] },
    {
      title: "Your business",
      items: [
        { href: "/partner/portal/leads", label: "My leads", Icon: Users, keywords: "contacts signups export" },
        { href: "/partner/portal/revenue", label: "Revenue", Icon: IndianRupee, keywords: "earnings share payouts" },
      ],
    },
    {
      title: "Channels",
      items: [
        ...(PARTNER_PAGE_EDITING
          ? [{ href: "/partner/portal/my-page", label: "My Page", Icon: Palette, keywords: "landing page branding logo" }]
          : []),
        { href: "/partner/portal/telegram", label: "Telegram", Icon: Send, keywords: "channel broadcasts style" },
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
    clearApiCache(); // the next account in this tab must not see these leads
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
