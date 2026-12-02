"use client";

import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import {
  CreditCard,
  FileText,
  LayoutDashboard,
  Link2,
  MessageCircle,
  Send,
  Settings,
  Users,
} from "lucide-react";
import { PortalShell, type PortalNavSection, type PortalNavItem } from "@/components/portal/PortalShell";

const ADMIN_SECTIONS: PortalNavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, keywords: "overview stats kpi" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/admin/partners", label: "Partners", Icon: Users, keywords: "affiliates mentors revenue share" },
      { href: "/admin/payments", label: "Payments", Icon: CreditCard, keywords: "sales crm rules transactions" },
      { href: "/admin/leads", label: "Leads", Icon: FileText, keywords: "registrations contacts csv" },
    ],
  },
  {
    title: "Automation",
    items: [
      { href: "/admin/webhooks", label: "Webhooks", Icon: Link2, keywords: "api integrations endpoints" },
      { href: "/admin/autodm", label: "AutoDM", Icon: MessageCircle, keywords: "instagram facebook meta dm" },
      { href: "/admin/telegram", label: "Telegram", Icon: Send, keywords: "broadcasts channels" },
    ],
  },
];

const ADMIN_FOOTER: PortalNavItem[] = [
  { href: "/admin/settings", label: "Settings", Icon: Settings, keywords: "password defaults disclaimer" },
];

export function AdminShell({ children, title }: { children: ReactNode; title?: string }) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <PortalShell
      portalLabel="Admin"
      homeHref="/admin"
      sections={ADMIN_SECTIONS}
      footerItems={ADMIN_FOOTER}
      externalLink={{ href: "/", label: "Live Site" }}
      user={{
        name: "Admin Console",
        subtitle: "System Administrator",
        settingsHref: "/admin/settings",
      }}
      onLogout={handleLogout}
      title={title}
    >
      {children}
    </PortalShell>
  );
}
