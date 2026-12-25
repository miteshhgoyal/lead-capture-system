"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/use-api";
import {
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import { ToastProvider } from "@/components/admin/Toast";
import { Avatar, Dropdown, Modal, SearchInput } from "@/components/admin/AdminPrimitives";
import { SiteLogo, SiteLogoMark } from "@/components/ui/SiteLogo";

export interface PortalNavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  keywords?: string;
}

export interface PortalNavSection {
  title: string;
  items: PortalNavItem[];
}

export interface PortalShellProps {
  portalLabel: string;
  homeHref: string;
  sections: PortalNavSection[];
  footerItems?: PortalNavItem[];
  externalLink?: { href: string; label: string };
  user: {
    name: string;
    subtitle: string;
    avatarUrl?: string;
    avatarPhoto?: boolean;
    settingsHref?: string;
  };
  onLogout: () => Promise<void>;
  title?: string;
  children: ReactNode;
}

export function PortalShell({
  portalLabel,
  homeHref,
  sections,
  footerItems = [],
  externalLink,
  user,
  onLogout,
  title,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const allItems = useMemo(
    () => [...sections.flatMap((s) => s.items), ...footerItems],
    [sections, footerItems]
  );

  const isCurrent = (href: string) => {
    if (href === homeHref || href === "/autodm") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const currentItem = allItems.find((item) => isCurrent(item.href));
  const pageTitle = title ?? currentItem?.label ?? "Overview";


  // Global keyboard shortcut: Cmd/Ctrl + K opens quick navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.href.toLowerCase().includes(q) ||
        i.keywords?.toLowerCase().includes(q)
    );
  }, [allItems, searchQuery]);

  const renderNavLink = (item: PortalNavItem) => {
    const active = isCurrent(item.href);
    const Icon = item.Icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? "lg:justify-center lg:px-0" : ""} ${
          active ? "bg-blue-signal/10 text-blue-signal" : "text-ink-black/70 hover:bg-stone-canvas hover:text-ink-black"
        }`}
      >
        <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className={`flex-1 truncate ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
      </Link>
    );
  };

  const openSearch = () => {
    setSearchQuery("");
    setSearchOpen(true);
  };

  return (
    <QueryClientProvider client={getQueryClient()}>
    <ToastProvider>
      <div className="portal-theme flex h-dvh overflow-hidden bg-stone-canvas font-sans text-ink-black antialiased">
        {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col border-r border-stone-border bg-pure-white transition-[transform,width] duration-200 lg:static lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          } ${collapsed ? "lg:w-[68px]" : "lg:w-60"}`}
        >
          <div className={`flex h-16 items-center gap-2 border-b border-stone-border ${collapsed ? "lg:justify-center lg:px-0" : ""} px-5`}>
            <Link href={homeHref} onClick={() => setMobileOpen(false)} aria-label={`${portalLabel} home`} className="flex min-w-0 items-center gap-2">
              {collapsed ? (
                <>
                  <SiteLogo forceLight className="h-7 lg:hidden" />
                  <SiteLogoMark className="hidden size-8 lg:inline-flex" />
                </>
              ) : (
                <SiteLogo forceLight className="h-7" />
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="ml-auto rounded-md p-1.5 text-warm-gray hover:bg-stone-canvas lg:hidden"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex-1 space-y-3 overflow-y-auto p-3" aria-label={`${portalLabel} navigation`}>
            {sections.map((section, idx) => (
              <div key={section.title} className={idx > 0 ? "border-t border-stone-border/70 pt-3" : ""}>
                <p className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-black/45 ${collapsed ? "lg:hidden" : ""}`}>
                  {section.title}
                </p>
                <div className="space-y-0.5">{section.items.map(renderNavLink)}</div>
              </div>
            ))}
          </nav>

          <div className="space-y-1 border-t border-stone-border p-3">
            {footerItems.map(renderNavLink)}
            <button
              type="button"
              onClick={onLogout}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-black/70 transition-colors hover:bg-down-bg hover:text-down ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
            >
              <LogOut className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`hidden w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-black/50 transition-colors hover:bg-stone-canvas hover:text-ink-black lg:flex ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
            >
              {collapsed ? <PanelLeftOpen className="size-4" aria-hidden="true" /> : <PanelLeftClose className="size-4" aria-hidden="true" />}
              <span className={collapsed ? "lg:hidden" : ""}>Collapse</span>
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-stone-border bg-pure-white px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md p-1.5 text-warm-gray hover:bg-stone-canvas lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <p className="truncate text-sm font-semibold text-ink-black">{pageTitle}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={openSearch}
                aria-label="Quick navigation search"
                className="hidden h-9 w-56 items-center justify-between rounded-lg border border-stone-border bg-stone-canvas px-3 text-sm text-warm-gray transition hover:border-stone-muted md:inline-flex"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="size-4" aria-hidden="true" />
                  Search
                </span>
                <kbd className="rounded border border-stone-border bg-pure-white px-1.5 text-[10px] font-medium text-warm-gray">⌘K</kbd>
              </button>
              <button
                type="button"
                onClick={openSearch}
                aria-label="Quick navigation search"
                className="inline-flex size-9 items-center justify-center rounded-lg text-warm-gray hover:bg-stone-canvas md:hidden"
              >
                <Search className="size-4" aria-hidden="true" />
              </button>
              {externalLink && (
                <Link
                  href={externalLink.href}
                  target="_blank"
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-stone-border px-3 text-sm font-medium text-ink-black transition hover:bg-stone-canvas sm:inline-flex"
                >
                  {externalLink.label}
                  <ExternalLink className="size-3.5 text-warm-gray" aria-hidden="true" />
                </Link>
              )}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="User account menu"
                    className="inline-flex h-9 items-center gap-2 rounded-lg pl-1 pr-2 transition hover:bg-stone-canvas"
                  >
                    <Avatar src={user.avatarUrl} photo={user.avatarPhoto} name={user.name} size="sm" />
                    <span className="hidden max-w-[140px] truncate text-sm font-medium text-ink-black xl:inline">{user.name}</span>
                  </button>
                }
              >
                <div className="border-b border-stone-border px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-ink-black">{user.name}</p>
                  <p className="truncate text-[11px] text-warm-gray">{user.subtitle}</p>
                </div>
                <div className="pt-1">
                  {user.settingsHref && (
                    <Link href={user.settingsHref} className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-ink-black transition hover:bg-stone-canvas">
                      <Settings className="size-3.5 text-warm-gray" aria-hidden="true" />
                      Settings
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs text-down transition hover:bg-down-bg"
                  >
                    <LogOut className="size-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </Dropdown>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto bg-stone-canvas">
            <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
          </main>
        </div>
      </div>

      {/* Quick Navigation Modal */}
      <Modal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Navigation"
        description="Jump to any page in your portal."
      >
        <div className="space-y-3">
          <SearchInput
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
            placeholder="Filter pages…"
          />
          <ul className="max-h-72 divide-y divide-stone-border overflow-y-auto rounded-[10px] border border-stone-border">
            {filteredRoutes.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-warm-gray">No matching pages.</li>
            ) : (
              filteredRoutes.map((item) => {
                const Icon = item.Icon;
                const active = isCurrent(item.href);
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(item.href);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition ${
                        active ? "bg-blue-wash/55 font-medium text-ink-black" : "text-ink-black hover:bg-stone-canvas"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`size-4 ${active ? "text-blue-signal" : "text-warm-gray"}`} strokeWidth={1.35} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronRight className="size-4 text-ash-gray" strokeWidth={1.35} aria-hidden="true" />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </Modal>
    </ToastProvider>
    </QueryClientProvider>
  );
}
