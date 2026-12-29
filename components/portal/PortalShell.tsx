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
        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${collapsed ? "lg:justify-center lg:px-0" : ""} ${
          active ? "bg-blue-wash font-semibold text-blue-signal" : "font-medium text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
        }`}
      >
        <Icon className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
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
          className={`fixed inset-y-0 left-0 z-40 flex w-[204px] shrink-0 flex-col border-r border-stone-border bg-pure-white transition-[transform,width] duration-200 lg:static lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "invisible -translate-x-full lg:visible"
          } ${collapsed ? "lg:w-[56px]" : ""}`}
        >
          <div className={`flex items-center gap-2 px-3.5 pb-1 pt-3 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
            <Link href={homeHref} onClick={() => setMobileOpen(false)} aria-label={`${portalLabel} home`} className="flex min-w-0 items-center gap-2">
              {collapsed ? (
                <>
                  <SiteLogo forceLight className="h-6 lg:hidden" />
                  <SiteLogoMark className="hidden size-7 lg:inline-flex" />
                </>
              ) : (
                <SiteLogo forceLight className="h-6" />
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="ml-auto rounded-md p-1 text-warm-gray hover:bg-stone-canvas lg:hidden"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <p className={`px-3.5 pb-1 text-xs text-warm-gray ${collapsed ? "lg:hidden" : ""}`}>{user.subtitle}</p>

          <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pb-3 pt-1" aria-label={`${portalLabel} navigation`}>
            {sections.map((section, idx) => (
              <div key={section.title || idx} className={idx > 0 ? "mt-2 border-t border-stone-border pt-2" : ""}>
                {section.title && (
                  <p className={`px-2.5 pb-1 text-[11px] font-medium text-ash-gray ${collapsed ? "lg:hidden" : ""}`}>{section.title}</p>
                )}
                <div className="space-y-px">{section.items.map(renderNavLink)}</div>
              </div>
            ))}
            {footerItems.length > 0 && <div className="mt-auto space-y-px border-t border-stone-border pt-2">{footerItems.map(renderNavLink)}</div>}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-stone-border bg-pure-white px-3 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md p-1 text-warm-gray hover:bg-stone-canvas lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="hidden rounded-md p-1 text-warm-gray hover:bg-stone-canvas hover:text-ink-black lg:block"
              >
                {collapsed ? <PanelLeftOpen className="size-4" aria-hidden="true" /> : <PanelLeftClose className="size-4" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={openSearch}
                aria-label="Jump to a page"
                className="inline-flex h-7 w-full max-w-64 items-center gap-2 rounded-[7px] bg-stone-canvas px-2.5 text-sm text-warm-gray transition hover:text-ink-black"
              >
                <Search className="size-3.5" aria-hidden="true" />
                <span className="flex-1 truncate text-left">Jump to…</span>
                <kbd className="hidden text-[11px] sm:inline">Ctrl+K</kbd>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {externalLink && (
                <Link
                  href={externalLink.href}
                  target="_blank"
                  aria-label={externalLink.label}
                  className="inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2 text-sm font-medium text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
                >
                  <span className="hidden sm:inline">{externalLink.label}</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              )}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="User account menu"
                    className="inline-flex h-8 items-center gap-2 rounded-lg px-1 transition hover:bg-stone-canvas"
                  >
                    <Avatar src={user.avatarUrl} photo={user.avatarPhoto} name={user.name} size="sm" />
                    <span className="hidden max-w-[160px] truncate text-sm font-semibold text-ink-black md:inline">{user.name}</span>
                  </button>
                }
              >
                <div className="border-b border-stone-border px-2.5 py-1.5">
                  <p className="truncate text-xs font-semibold text-ink-black">{user.name}</p>
                  <p className="truncate text-[11px] text-warm-gray">{user.subtitle}</p>
                </div>
                <div className="pt-1">
                  {user.settingsHref && (
                    <Link href={user.settingsHref} className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-ink-black transition hover:bg-stone-canvas">
                      <Settings className="size-3.5 text-warm-gray" aria-hidden="true" />
                      Settings
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-down transition hover:bg-down-bg"
                  >
                    <LogOut className="size-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </Dropdown>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto bg-stone-canvas">
            <div className="mx-auto w-full max-w-[1320px] px-3 pb-10 pt-4 sm:px-5">{children}</div>
          </main>
        </div>

      {/* Quick navigation */}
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
      </div>
    </ToastProvider>
    </QueryClientProvider>
  );
}
