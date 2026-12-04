"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Bell,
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
import { Avatar, Breadcrumb, Dropdown, Modal, SearchInput } from "@/components/admin/AdminPrimitives";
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

  const renderNavLink = (item: PortalNavItem, isRail: boolean) => {
    const active = isCurrent(item.href);
    const Icon = item.Icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        title={isRail ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={`group flex min-h-9 items-center gap-3 rounded-full px-3 py-1.5 text-[14px] transition-colors duration-150 ${
          isRail ? "justify-center px-0" : ""
        } ${
          active
            ? "border border-stone-border bg-stone-canvas font-medium text-ink-black"
            : "border border-transparent font-normal text-warm-gray hover:bg-stone-canvas/70 hover:text-ink-black"
        }`}
      >
        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-[4px] transition-colors duration-150 ${
            active
              ? "text-blue-signal"
              : "text-ash-gray group-hover:text-ink-black"
          }`}
        >
          <Icon className="size-[17px]" strokeWidth={1.35} aria-hidden="true" />
        </span>
        {!isRail && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const renderSidebarContent = (isRail: boolean) => (
    <div className="flex h-full flex-col justify-between overflow-y-auto">
      <div>
        {/* Brand + Collapse Toggle */}
        <div
          className={`flex h-16 items-center border-b border-stone-border ${
            isRail ? "justify-center px-2" : "justify-between gap-2 px-4"
          }`}
        >
          <Link
            href={homeHref}
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${portalLabel} home`}
          >
            {isRail ? (
              <SiteLogoMark className="size-8" />
            ) : (
              <>
                <SiteLogo forceLight className="h-7" />
                <span className="shrink-0 rounded-full border border-stone-border bg-stone-canvas px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-warm-gray">
                  {portalLabel}
                </span>
              </>
            )}
          </Link>

          {!isRail && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden size-8 shrink-0 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black lg:inline-flex"
            >
              <PanelLeftClose className="size-4" strokeWidth={1.35} aria-hidden="true" />
            </button>
          )}
        </div>

        {isRail && (
          <div className="hidden justify-center border-b border-stone-border py-2 lg:flex">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
            >
              <PanelLeftOpen className="size-4" strokeWidth={1.35} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav aria-label={`${portalLabel} navigation`} className="space-y-6 px-3 py-5">
          {sections.map((section) => (
            <div key={section.title} className="space-y-1">
              {!isRail && (
                <div className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-ash-gray">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">{section.items.map((item) => renderNavLink(item, isRail))}</div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer group: Settings / Account / Logout */}
      <div className="space-y-2.5 border-t border-stone-border p-3">
        {footerItems.length > 0 && (
          <div className="space-y-0.5 pb-1">{footerItems.map((item) => renderNavLink(item, isRail))}</div>
        )}

        <div
          className={`flex items-center gap-2.5 rounded-[10px] border border-stone-border bg-stone-canvas p-2 ${
            isRail ? "justify-center" : ""
          }`}
        >
          <Avatar src={user.avatarUrl} name={user.name} size="sm" />
          {!isRail && (
            <div className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-ink-black">{user.name}</span>
              <span className="block truncate text-[11px] text-warm-gray">{user.subtitle}</span>
            </div>
          )}
          {!isRail && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
            >
              <LogOut className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
            </button>
          )}
        </div>

        {isRail && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-full items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
          >
            <LogOut className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="portal-theme flex h-dvh overflow-hidden bg-stone-canvas font-sans text-ink-black antialiased">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-stone-border bg-pure-white transition-[width] duration-200 ease-out lg:flex ${
            collapsed ? "w-[72px]" : "w-[256px]"
          }`}
        >
          {renderSidebarContent(collapsed)}
        </aside>

        {/* Mobile Sidebar Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-backdrop backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-[264px] max-w-[85vw] border-r border-stone-border bg-pure-white shadow-seline-xl animate-[f-modalin_.2s_ease-out]">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-4 z-10 inline-flex size-8 items-center justify-center rounded-full text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
              >
                <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
              </button>
              {renderSidebarContent(false)}
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* 64px Top Bar */}
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-stone-border bg-pure-white px-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-stone-border text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="size-4" strokeWidth={1.35} aria-hidden="true" />
              </button>

              <Breadcrumb
                items={[
                  { label: portalLabel, href: homeHref },
                  { label: pageTitle },
                ]}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {/* Global Search / Command Trigger */}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(true);
                }}
                aria-label="Quick navigation search"
                className="hidden h-9 w-56 items-center justify-between rounded-full border border-stone-border bg-stone-canvas px-3.5 text-xs text-warm-gray transition hover:border-blue-edge hover:text-ink-black md:inline-flex"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="size-3.5 text-ash-gray" strokeWidth={1.35} aria-hidden="true" />
                  <span>Jump to page…</span>
                </span>
                <kbd className="rounded-full border border-stone-border bg-pure-white px-2 py-0.5 text-[10px] font-medium text-warm-gray">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(true);
                }}
                aria-label="Quick navigation search"
                className="inline-flex size-9 items-center justify-center rounded-full border border-stone-border text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black md:hidden"
              >
                <Search className="size-4" strokeWidth={1.35} aria-hidden="true" />
              </button>

              {externalLink && (
                <Link
                  href={externalLink.href}
                  target="_blank"
                  className="hidden h-9 items-center gap-1.5 rounded-full border border-stone-border bg-transparent px-4 text-xs font-normal text-ink-black transition hover:border-stone-muted hover:bg-stone-canvas sm:inline-flex"
                >
                  <span>{externalLink.label}</span>
                  <ExternalLink className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
                </Link>
              )}

              {/* Notifications / Quick Status Menu */}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="Portal shortcuts and status"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-stone-border text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
                  >
                    <Bell className="size-4" strokeWidth={1.35} aria-hidden="true" />
                  </button>
                }
              >
                <div className="px-2.5 py-2">
                  <p className="text-xs font-medium text-ink-black">{portalLabel} Workspace</p>
                  <p className="mt-0.5 text-xs text-warm-gray">Use ⌘K anywhere to jump between sections.</p>
                </div>
                {externalLink && (
                  <Link
                    href={externalLink.href}
                    target="_blank"
                    className="flex items-center justify-between rounded-[6px] px-2.5 py-2 text-xs font-normal text-ink-black transition hover:bg-stone-canvas"
                  >
                    <span>{externalLink.label}</span>
                    <ExternalLink className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
                  </Link>
                )}
              </Dropdown>

              {/* User Avatar Menu */}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="User account menu"
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-stone-border bg-pure-white pl-1 pr-2.5 transition hover:bg-stone-canvas"
                  >
                    <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                    <span className="hidden max-w-[120px] truncate text-xs font-normal text-ink-black xl:inline">
                      {user.name}
                    </span>
                  </button>
                }
              >
                <div className="border-b border-stone-border px-2.5 py-2">
                  <p className="truncate text-xs font-medium text-ink-black">{user.name}</p>
                  <p className="truncate text-[11px] text-warm-gray">{user.subtitle}</p>
                </div>
                <div className="pt-1">
                  {user.settingsHref && (
                    <Link
                      href={user.settingsHref}
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-xs font-normal text-ink-black transition hover:bg-stone-canvas"
                    >
                      <Settings className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
                      <span>Settings</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-xs font-normal text-down transition hover:bg-down-bg"
                  >
                    <LogOut className="size-3.5" strokeWidth={1.35} aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </Dropdown>
            </div>
          </header>

          {/* Main Scrolling Content */}
          <main className="flex-1 overflow-y-auto bg-stone-canvas">
            <div className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 lg:px-10">
              {children}
            </div>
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
  );
}
