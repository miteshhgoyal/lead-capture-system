"use client";

import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { clearApiCache } from "@/lib/use-api";
import {
  CreditCard,
  FileText,
  LayoutDashboard,
  ChartColumn,
  Landmark,
  MessagesSquare,
  MessageCircle,
  Network,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PortalShell, type PortalNavSection, type PortalNavItem } from "@/components/portal/PortalShell";

/** Limited on the server to what the viewer may see, so every role shares these pages. */
const MESSAGES: PortalNavItem = { href: "/admin/messages", label: "Messages", Icon: MessagesSquare, keywords: "telegram bot channel send schedule ai broadcasts" };
const ANALYTICS: PortalNavItem = { href: "/admin/analytics", label: "Analytics", Icon: ChartColumn, keywords: "telegram channels followers views audience quality" };
const BYNIX: PortalNavItem = { href: "/admin/bynix", label: "Bynix links", Icon: Landmark, keywords: "account tracking invite" };

const ADMIN_SECTIONS: PortalNavSection[] = [
  { title: "", items: [{ href: "/admin", label: "Dashboard", Icon: LayoutDashboard, keywords: "overview stats kpi signups clicks traffic" }] },
  {
    title: "Growth",
    items: [
      MESSAGES,
      ANALYTICS,
      { href: "/admin/autodm", label: "AutoDM", Icon: MessageCircle, keywords: "instagram facebook meta dm automation" },
    ],
  },
  {
    title: "Business",
    items: [
      { href: "/admin/partners", label: "Partners", Icon: Users, keywords: "affiliates mentors revenue share performance" },
      { href: "/admin/leads", label: "Leads", Icon: FileText, keywords: "registrations contacts csv webhooks api integrations" },
      { href: "/admin/payments", label: "Payments", Icon: CreditCard, keywords: "sales crm rules transactions" },
      BYNIX,
    ],
  },
];

/** Pinned to the bottom of the sidebar. */
const ADMIN_FOOTER: PortalNavItem[] = [
  { href: "/admin/users", label: "Team", Icon: ShieldCheck, keywords: "trader subadmin staff tree revenue created by" },
  { href: "/admin/settings", label: "Settings", Icon: Settings, keywords: "password defaults disclaimer" },
];

/** Sub-admins only manage the partners they created and see their own tree. */
const SUBADMIN_SECTIONS: PortalNavSection[] = [
  { title: "", items: [{ href: "/admin/overview", label: "Dashboard", Icon: LayoutDashboard, keywords: "signups clicks traffic calendar" }] },
  { title: "Growth", items: [MESSAGES, ANALYTICS] },
  {
    title: "My area",
    items: [
      { href: "/admin/partners", label: "My partners", Icon: Users, keywords: "affiliates mentors create" },
      BYNIX,
      { href: "/admin/team", label: "My tree", Icon: Network, keywords: "revenue leads stats tree" },
    ],
  },
];

/** Traders push messages to the partners' channels and watch how they are seen. */
const TRADER_SECTIONS: PortalNavSection[] = [{ title: "", items: [MESSAGES, ANALYTICS] }];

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
      homeHref={trader ? "/admin/messages" : sub ? "/admin/overview" : "/admin"}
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
