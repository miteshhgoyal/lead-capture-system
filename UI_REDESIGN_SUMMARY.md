# UI Redesign Summary — FCL Portals

## 1. Design Decisions & Visual System

The entire visual layer and page layout of all FCL portals (**Admin Console**, **Partner Portal**, and **AutoDM Module**, including portal login screens) has been redesigned end-to-end while keeping all business logic, API endpoints, routing, auth guards, permissions, and prop contracts intact. Public landing and marketing pages were left untouched.

- **Single Brand Color (`#004FEC`):** Anchored `primary-600` directly to the exact brand blue sampled from `public/logo-light.png` (`#004fec`, with `#0089fc` from `public/logo-dark.png` informing the dark-mode ramp). Removed all secondary brand/accent colors (legacy purple/indigo `#3b36e0`, teal `#0f766e`, and warm gold `#f2b33d` portal accents).
- **Cool Slate Neutrals & Bento Framing:** Replaced the flat `#f7f6f1` / square-cornered (`border-radius: 0 !important`) portal theme with cool slate surfaces (`#f6f8fb` app canvas, `#ffffff` cards, `#eef2f7` subtle alt surfaces, `#e6eaf0` hairlines, `#0f172a` headings, `#525e70` muted text), `8px` control radius, `14px–16px` (`rounded-2xl`) card radius, `999px` status pills, and subtle `shadow-card` (`0 1px 2px`) with `shadow-popover` reserved for overlays.
- **Semantic Status Colors Only:** Green (`--up`), amber (`--warn`), red (`--down`), and blue info (`--info`) are used strictly for statuses, deltas, and alerts—never as decorative brand accents.
- **Dark Mode Parity:** Preserved `useThemeMode` (`fogm-theme`) with high-contrast dark slate tokens (`#0b1120` canvas, `#111827` cards, `#1a62f0` primary fills, `#60a5fa` accessible text accents).
- **Unified Shell (`PortalShell`):** Replaced duplicated sidebar/topbar code in `AdminShell` and `PartnerShell` with a shared collapsible `264px` → `72px` icon-rail left sidebar (uppercase section labels, `1.5px`-stroke Lucide icons inside rounded tiles, `primary-50` active state) and a `64px` top bar with `Breadcrumb`, `⌘K` quick-navigation search modal, theme toggle, notifications, and user menu.

---

## 2. Design Token Reference (`.portal-theme` in `app/globals.css`)

| Token | Light Value | Dark Value | Role |
| --- | --- | --- | --- |
| `--primary-50` | `#eef4ff` | `rgba(37, 99, 235, 0.16)` | Active nav bg, selected rows, soft buttons |
| `--primary-100` | `#dbe7ff` | `rgba(37, 99, 235, 0.28)` | Active nav icon tile, soft button hover |
| `--primary-500` | `#1f6bff` | `#3b82f6` | Chart primary series, focus rings |
| `--primary-600` | `#004fec` | `#1a62f0` | Brand anchor: primary CTAs, active indicators |
| `--primary-700` | `#003ec2` | `#004fec` | Primary hover, text on `primary-50` |
| `--bg` | `#f6f8fb` | `#0b1120` | App shell background |
| `--bg-alt` | `#eef2f7` | `#162033` | Table headers, segmented control track |
| `--card` | `#ffffff` | `#111827` | Card & modal surfaces |
| `--hairline` | `#e6eaf0` | `#1e293b` | 1px card & table borders |
| `--ink` | `#0f172a` | `#f8fafc` | Headings & primary values |
| `--mute` | `#525e70` | `#94a3b8` | Secondary copy & labels (≥ 4.5:1 AA) |
| `--up` / `--up-bg` | `#15803d` / `#f0fdf4` | `#4ade80` / `rgba(34,197,94,0.14)` | Success / positive delta |
| `--warn` / `--warn-bg` | `#b45309` / `#fffbeb` | `#fbbf24` / `rgba(245,158,11,0.14)` | Warning / pending review |
| `--down` / `--down-bg` | `#dc2626` / `#fef2f2` | `#f87171` / `rgba(239,68,68,0.14)` | Danger / negative delta / errors |

---

## 3. Component Usage Guide

- **Primitives (`@/components/admin/AdminPrimitives`):**
  - `Button`: `variant="primary" | "secondary" | "soft" | "danger" | "ghost"`, `size="sm" | "md" | "lg" | "icon"`, `iconOnly`, `loading`, `icon`. Use `variant="soft"` for secondary export/utility actions (`Export Data`).
  - `StatTile` & `FormatCurrency`: Renders KPI card with soft-blue icon tile, optional `href` ghost `↗` action, lighter currency prefix (`₹` in `font-normal text-mute`), `tabular-nums`, and `DeltaChip`.
  - `Card` & `CardHeader`: White `rounded-2xl` surface with `border-hairline shadow-card`; `CardHeader` pairs title/description on left with ghost `↗` link or action on right.
  - `SearchInput`, `NativeSelect`, `Select`, `DatePickerTrigger`, `Checkbox`, `Radio`, `Switch`, `Textarea`, `Tabs`, `SegmentedControl`, `Badge`, `DeltaChip`, `Avatar`, `Tooltip`, `Dropdown`, `Modal`, `Pagination`, `Breadcrumb`, `Progress`, `MultiSegmentProgress`, `Skeleton`, `EmptyState`, `ErrorState`.
- **Composite & Layout:**
  - `SettingsSection` (`@/components/admin/FormField`): Sectioned 12-col settings row (4 cols title/helper, 8 cols inputs, tinted footer action bar).
  - `DataTable` (`@/components/admin/DataTable`): 48px rows, sticky header, column visibility menu, skeleton loading, inline `ErrorState` w/ retry, `EmptyState`, and `Pagination` footer.
  - `PortalCharts` (`@/components/portal/PortalCharts`): `PortalBarChart`, `PortalAreaChart` (20%→0% gradient + crosshair + dark tooltip), and `PortalStackedBarChart`.

---

## 4. Before / After Summary by Page

| Area | Before | After |
| --- | --- | --- |
| **Portal Shell** (`AdminShell`, `PartnerShell`) | Duplicated fixed 256px sidebars, gradient active pills, inline SVGs, no search/collapse | Unified `PortalShell`: collapsible 264px→72px icon rail, section labels, `primary-50` active tiles, 64px top bar w/ `⌘K` navigation modal, notifications & user menus |
| **Admin Overview** (`/admin`) | 4 flat KPI cards + raw div chart + rainbow status colors, no loading/error states | 12-col bento: 3 stacked KPI cards + primary `PortalBarChart`, `PortalAreaChart` + `MultiSegmentProgress` status breakdown, Top Partners & Demographics, `Skeleton`/`ErrorState` |
| **Admin Leads / Payments / Partners** | Ad-hoc filter inputs, hardcoded blue/amber/gold badges, inline SVGs, plain loading text | Unified filter bars (`SearchInput`, `NativeSelect`, `DatePickerTrigger`), soft-blue `Export Data`, 48px tables + mobile cards, `Switch` & `Badge`, `Drawer` & `ConfirmDialog` |
| **Admin Settings & Partner Account / My Page** | Long flat form cards, `#0f766e` hex fallback | Sticky left sub-nav + `SettingsSection` (title/helper left, controls right) |
| **Admin Webhooks & Telegram** | Custom tab bars, plain `Loading…` text, missing error states | `Tabs`, `CardHeader`, metric strips, `Pagination`, `Skeleton`/`EmptyState`/`ErrorState` |
| **Partner Overview & Onboarding** | Square hairline matrix, `#f2b33d` bell, `Date.now()` lint error | Bento Leads & Earnings KPI sections, `ShareLinkCard`, workflow stepper `OnboardingCard` w/ blue connectors, 48px Recent Leads table |
| **AutoDM Module** (`/autodm/*`, `/admin/autodm`) | Emojis (`👇📩🙌✓✗`), raw bar chart, ESLint purity & link errors | Dotted-grid flow cards (`.portal-canvas-dots`), emoji-free stepper & DM preview, `PortalStackedBarChart` analytics, split `ConversationsView`, `ErrorState` w/ retry |
| **Portal Auth** (`/admin/login`, `/partner/login`) | Purple `f-blob` background, `OS` gradient square | Clean centered card on `#f6f8fb` surface, `SiteLogo`, brand blue CTA & links, Lucide theme toggle |

---

## 5. Follow-Ups & "Needs Decision"

- **Pre-existing non-portal ESLint errors:** `pnpm lint` still reports pre-existing errors in out-of-scope public/test files (`__tests__/landing-render.test.ts`, `app/data-deletion/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `components/landing/LandingPage.tsx`, `components/landing/registry.tsx`). Zero errors or warnings remain in any portal file.
- **Native confirm/prompt calls:** Imperative `window.confirm` / `window.prompt` dialogs in `AdminConsole.tsx`, `AutomationsList.tsx`, `Overview.tsx`, `app/admin/leads/page.tsx` (bulk delete), and `app/admin/webhooks/page.tsx` (rename) were preserved per the constraint not to alter logic/handlers.
