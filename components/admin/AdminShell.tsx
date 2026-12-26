"use client";

import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { clearApiCache } from "@/lib/use-api";
import {
  CreditCard,
  FileText,
  LayoutDashboard,
  Link2,
  ChartColumn,
  Landmark,
  MessagesSquare,
  MessageCircle,
  Send,
  Network,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PortalShell, type PortalNavSection, type PortalNavItem } from "@/components/portal/PortalShell";

/** Limited on the server to what the viewer may see, so both roles share these pages. */
const HUB_SECTION: PortalNavSection = {
  title: "Growth",
  items: [
    { href: "/admin/overview", label: "Overview", Icon: LayoutDashboard, keywords: "signups clicks traffic calendar" },
    { href: "/admin/messages", label: "Messages", Icon: MessagesSquare, keywords: "telegram bot channel send schedule" },
    { href: "/admin/analytics", label: "Analytics", Icon: ChartColumn, keywords: "channels followers views quality" },
    { href: "/admin/bynix", label: "Bynix links", Icon: Landmark, keywords: "account tracking invite" },
  ],
};

const ADMIN_SECTIONS: PortalNavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, keywords: "overview stats kpi" },
    ],
  },
  HUB_SECTION,
  {
    title: "Operations",
    items: [
      { href: "/admin/partners", label: "Partners", Icon: Users, keywords: "affiliates mentors revenue share" },
      { href: "/admin/payments", label: "Payments", Icon: CreditCard, keywords: "sales crm rules transactions" },
      { href: "/admin/leads", label: "Leads", Icon: FileText, keywords: "registrations contacts csv" },
    ],
  },
  {
    title: "Team",
    items: [
      { href: "/admin/users", label: "Sub-admins, traders", Icon: ShieldCheck, keywords: "trader subadmin team staff tree revenue created by" },
    ],
  },
  {
    title: "Automation",
    items: [
      { href: "/admin/webhooks", label: "Webhooks", Icon: Link2, keywords: "api integrations endpoints" },
      { href: "/admin/autodm", label: "AutoDM", Icon: MessageCircle, keywords: "instagram facebook meta dm" },
      { href: "/admin/telegram", label: "AI broadcasts", Icon: Send, keywords: "telegram broadcasts channels" },
      { href: "/admin/telegram-dashboard", label: "Telegram dashboard", Icon: ChartColumn, keywords: "telegram views audience analytics" },
    ],
  },
];

const ADMIN_FOOTER: PortalNavItem[] = [
  { href: "/admin/settings", label: "Settings", Icon: Settings, keywords: "password defaults disclaimer" },
];

/** Sub-admins only manage the partners they created and see their own tree. */
const SUBADMIN_SECTIONS: PortalNavSection[] = [
  HUB_SECTION,
  {
    title: "My Area",
    items: [
      { href: "/admin/partners", label: "My Partners", Icon: Users, keywords: "affiliates mentors create" },
      { href: "/admin/team", label: "My Tree", Icon: Network, keywords: "revenue leads stats tree" },
    ],
  },
];

/** Traders push messages to the partners' channels and watch how they are seen. */
const TRADER_SECTIONS: PortalNavSection[] = [
  {
    title: "Trader",
    items: [
      { href: "/admin/telegram", label: "AI broadcasts", Icon: Send, keywords: "telegram broadcasts channels trades" },
      { href: "/admin/telegram-dashboard", label: "Dashboard", Icon: ChartColumn, keywords: "telegram views audience analytics" },
    ],
  },
];

export function AdminShell({
  children,
  title,
  role = "admin",
  name,
}: {
  children: ReactNode;
  title?: string;
  role?: "superadmin" | "admin" | "subadmin" | "trader";
  name?: string;
}) {
  const sub = role === "subadmin";
  const trader = role === "trader";
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    clearApiCache();
    router.replace("/admin/login");
  };

  return (
    <PortalShell
      portalLabel="Admin"
      homeHref={trader ? "/admin/telegram" : sub ? "/admin/overview" : "/admin"}
      sections={trader ? TRADER_SECTIONS : sub ? SUBADMIN_SECTIONS : ADMIN_SECTIONS}
      footerItems={sub || trader ? [] : ADMIN_FOOTER}
      externalLink={{ href: "/", label: "Live Site" }}
      user={{
        name: name || "Admin Console",
        subtitle: trader ? "Trader" : sub ? "Sub-admin" : role === "superadmin" ? "Super Admin" : "Administrator",
        settingsHref: trader ? undefined : sub ? "/admin/team" : "/admin/settings",
      }}
      onLogout={handleLogout}
      title={title}
    >
      {children}
    </PortalShell>
  );
}
