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
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { ToastProvider } from "@/components/admin/Toast";
import { Avatar, Breadcrumb, Dropdown, Modal, SearchInput } from "@/components/admin/AdminPrimitives";
import { SiteLogo, SiteLogoMark } from "@/components/ui/SiteLogo";
import { useThemeMode } from "@/components/theme-mode";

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
  const { mode, toggle: toggleTheme } = useThemeMode();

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
        className={`group flex min-h-10 items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors duration-150 ${
          isRail ? "justify-center" : ""
        } ${
          active
            ? "bg-primary-50 font-semibold text-primary-700"
            : "font-medium text-mute hover:bg-surface-hover hover:text-ink"
        }`}
      >
        <span
          className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
            active
              ? "bg-primary-100 text-primary-700"
              : "bg-bg-alt/70 text-mute group-hover:bg-bg-alt group-hover:text-ink"
          }`}
        >
          <Icon className="size-[18px]" strokeWidth={1.6} aria-hidden="true" />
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
          className={`flex h-16 items-center border-b border-hairline ${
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
                <SiteLogo className="h-7" />
                <span className="shrink-0 rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-700">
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
              className="hidden size-8 shrink-0 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink lg:inline-flex"
            >
              <PanelLeftClose className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        {isRail && (
          <div className="hidden justify-center border-b border-hairline py-2 lg:flex">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="inline-flex size-8 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink"
            >
              <PanelLeftOpen className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav aria-label={`${portalLabel} navigation`} className="space-y-5 px-3 py-4">
          {sections.map((section) => (
            <div key={section.title} className="space-y-1">
              {!isRail && (
                <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-faint">
                  {section.title}
                </div>
              )}
              <div className="space-y-1">{section.items.map((item) => renderNavLink(item, isRail))}</div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer group: Settings / Account / Logout */}
      <div className="space-y-2 border-t border-hairline p-3">
        {footerItems.length > 0 && (
          <div className="space-y-1 pb-1">{footerItems.map((item) => renderNavLink(item, isRail))}</div>
        )}

        <div
          className={`flex items-center gap-2.5 rounded-xl border border-hairline bg-bg/60 p-2 ${
            isRail ? "justify-center" : ""
          }`}
        >
          <Avatar src={user.avatarUrl} name={user.name} size="sm" />
          {!isRail && (
            <div className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-ink">{user.name}</span>
              <span className="block truncate text-[11px] text-mute">{user.subtitle}</span>
            </div>
          )}
          {!isRail && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-mute transition hover:bg-down-bg hover:text-down"
            >
              <LogOut className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </div>

        {isRail && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-10 w-full items-center justify-center rounded-xl text-mute transition hover:bg-down-bg hover:text-down"
          >
            <LogOut className="size-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="portal-theme flex h-dvh overflow-hidden bg-bg font-sans text-ink antialiased">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-hairline bg-card transition-[width] duration-200 ease-out lg:flex ${
            collapsed ? "w-[72px]" : "w-[264px]"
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
            <div className="fixed inset-y-0 left-0 w-[264px] max-w-[85vw] border-r border-hairline bg-card shadow-popover animate-[f-modalin_.2s_ease-out]">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-4 z-10 inline-flex size-8 items-center justify-center rounded-lg text-mute hover:bg-bg-alt hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              {renderSidebarContent(false)}
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* 64px Top Bar */}
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-hairline bg-card px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="size-5" strokeWidth={1.5} aria-hidden="true" />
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
                className="hidden h-9 w-56 items-center justify-between rounded-lg border border-hairline-strong bg-bg px-3 text-xs text-mute transition hover:border-primary-300 hover:text-ink md:inline-flex"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="size-3.5 text-faint" strokeWidth={1.5} aria-hidden="true" />
                  <span>Jump to page…</span>
                </span>
                <kbd className="rounded border border-hairline bg-card px-1.5 py-0.5 text-[10px] font-semibold text-mute">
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
                className="inline-flex size-10 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink md:hidden"
              >
                <Search className="size-4.5" strokeWidth={1.5} aria-hidden="true" />
              </button>

              {externalLink && (
                <Link
                  href={externalLink.href}
                  target="_blank"
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-hairline-strong bg-card px-3 text-xs font-medium text-ink transition hover:border-primary-300 hover:bg-surface-hover sm:inline-flex"
                >
                  <span>{externalLink.label}</span>
                  <ExternalLink className="size-3.5 text-mute" strokeWidth={1.5} aria-hidden="true" />
                </Link>
              )}

              {/* Notifications / Quick Status Menu */}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="Portal shortcuts and status"
                    className="inline-flex size-10 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink"
                  >
                    <Bell className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                }
              >
                <div className="px-2.5 py-2">
                  <p className="text-xs font-semibold text-ink">{portalLabel} Workspace</p>
                  <p className="mt-0.5 text-xs text-mute">Use ⌘K anywhere to jump between sections.</p>
                </div>
                {externalLink && (
                  <Link
                    href={externalLink.href}
                    target="_blank"
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-ink transition hover:bg-surface-hover"
                  >
                    <span>{externalLink.label}</span>
                    <ExternalLink className="size-3.5 text-mute" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                )}
              </Dropdown>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex size-10 items-center justify-center rounded-lg text-mute transition hover:bg-bg-alt hover:text-ink"
                aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
                title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
              >
                {mode === "dark" ? (
                  <Sun className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Moon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>

              {/* User Avatar Menu */}
              <Dropdown
                trigger={
                  <button
                    type="button"
                    aria-label="User account menu"
                    className="inline-flex h-10 items-center gap-2 rounded-lg px-1.5 transition hover:bg-bg-alt"
                  >
                    <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                    <span className="hidden max-w-[120px] truncate text-xs font-medium text-ink xl:inline">
                      {user.name}
                    </span>
                  </button>
                }
              >
                <div className="border-b border-hairline px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-[11px] text-mute">{user.subtitle}</p>
                </div>
                <div className="pt-1">
                  {user.settingsHref && (
                    <Link
                      href={user.settingsHref}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink transition hover:bg-surface-hover"
                    >
                      <Settings className="size-3.5 text-mute" strokeWidth={1.5} aria-hidden="true" />
                      <span>Settings</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-down transition hover:bg-down-bg"
                  >
                    <LogOut className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </Dropdown>
            </div>
          </header>

          {/* Main Scrolling Content */}
          <main className="flex-1 overflow-y-auto bg-bg">
            <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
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
          <ul className="max-h-72 divide-y divide-hairline overflow-y-auto rounded-xl border border-hairline">
            {filteredRoutes.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-mute">No matching pages.</li>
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
                        active ? "bg-primary-50 font-semibold text-primary-700" : "text-ink hover:bg-surface-hover"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="size-4 text-mute" strokeWidth={1.5} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronRight className="size-4 text-faint" strokeWidth={1.5} aria-hidden="true" />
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
