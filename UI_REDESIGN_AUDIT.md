# UI Redesign Audit — FCL Portals

**Scope:** All FCL portal applications (Admin Console `/admin/*`, Partner Portal `/partner/portal/*`, Portal Auth `/admin/login` & `/partner/login`, and AutoDM Portal Module `/autodm/*` & `/admin/autodm`).  
**Excluded:** Public landing pages (`app/page.tsx`, `app/[slug]/page.tsx`, `components/landing/*`), public partner join/marketing pages (`app/partner/join/page.tsx`, `app/partners/*`, `components/partner/PartnerSignupForm.tsx`), legal/compliance public pages (`app/privacy`, `app/terms`, `app/contact`, `app/data-deletion`, `app/autodm/data-deletion-status/[code]`), and dev preview (`app/dev/layouts`).

---

## 1. Stack & Architecture Summary

- **Framework:** Next.js `16.4.3` (App Router, React `19.3.0`, TypeScript `^5`, Turbopack)
- **Package Manager:** `pnpm@11.22.0`
- **Styling Approach:** Tailwind CSS `^4` (`@import "tailwindcss";` + `@theme inline` + CSS custom properties in `app/globals.css`). Portal styling is scoped under `.portal-theme`.
- **Component Library:** Custom primitives in `components/admin/` (`AdminPrimitives.tsx`, `DataTable.tsx`, `Drawer.tsx`, `ConfirmDialog.tsx`, `FormField.tsx`, `Toast.tsx`) plus unified shell & charts in `components/portal/` (`PortalShell.tsx`, `PortalCharts.tsx`). No third-party UI kit.
- **Icon Library:** Unified on `lucide-react` (`1.5px`–`1.75px` stroke, `16px`/`20px` sizes). All ~18 legacy inline `<svg>` icons and 5 emojis in portal TSX were removed.
- **Chart Library:** Zero-dependency custom SVG/HTML data visualizations in `components/portal/PortalCharts.tsx` (`PortalBarChart`, `PortalAreaChart`, `PortalStackedBarChart`).
- **Brand Primary Blue Anchor:** Extracted from `public/logo-light.png` (`.com` wordmark & swoosh): **`#004FEC`** (anchored at `primary-600`, with `#0089FC` from `public/logo-dark.png` mapped into dark-mode ramp). Full `primary-50` → `primary-900` tonal scale + cool slate neutrals (`#F6F8FB` bg, `#FFFFFF` card, `#E6EAF0` border, `#0F172A` ink).

---

## 2. Token & Consistency Audit Summary (Before → After)

- **Hardcoded colors in portal TSX outside token files:** `89` occurrences before → **`0` occurrences after** (all portal UI now reads CSS token variables via Tailwind `@theme inline`).
- **Inline `<svg>` icon elements:** `18` before → **`0` after** (only the SVG area chart in `PortalCharts.tsx` uses `<svg>`).
- **Emoji used as UI icons:** `5` (`👇📩🙌✓✗` in `AutomationForm.tsx`) → **`0` after** (replaced with Lucide icons & clean copy).
- **Duplicated shells, switches, pagers & tabs:** Unified `AdminShell` and `PartnerShell` on `PortalShell`; unified toggle switches on `Switch`; unified paginators on `Pagination`; unified tabs/range switchers on `Tabs` & `SegmentedControl`.
- **Missing loading / empty / error states:** Added `Skeleton`, `EmptyState`, and `ErrorState` with retry handlers across Admin Overview, Leads, Partners, Payments, Webhooks, Telegram, Settings, and AutoDM views.

---

## 3. Complete File Inventory & Audit Table (60 Audited + 2 New Shared Modules)

| # | File | Type | Current Problems (Pre-Redesign) | Planned & Implemented Change | Batch | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `app/globals.css` | style | `.portal-theme` forced `border-radius: 0 !important`, `box-shadow: none !important`, warm beige `#f7f6f1` bg, `#1d4ed8` blue, `--up: #1d4ed8`, legacy gold/amber overrides | Replaced `.portal-theme` with cool slate neutrals + `#004fec` primary-50..900 scale, semantic status tokens (up/warn/down/info), 8/14/999px radii, subtle card elevation, dark mode parity, `.portal-canvas-dots` & `.portal-skeleton`, reduced-motion rules; landing CSS untouched | A | done |
| 2 | `components/theme-mode.ts` | hook/util | Shared light/dark theme mode store | Reviewed: works seamlessly with updated `.portal-theme` and `.dark` class | A | reviewed – no change |
| 3 | `components/ui/SiteLogo.tsx` | component | Unused eslint-disable directives; lacked collapsed rail mark | Removed unused directives; added `SiteLogoMark` for collapsed sidebar rail while preserving `SiteLogo` | A | done |
| 4 | `components/admin/AdminPrimitives.tsx` | component | Missing `soft`/icon-only buttons, `SearchInput`, `Checkbox`, `Radio`, `Tabs`, `SegmentedControl`, `DeltaChip`, `Avatar`, `Tooltip`, `Dropdown`, `Modal`, `Pagination`, `Breadcrumb`, `Progress`, `MultiSegmentProgress`, `ErrorState`, `CardHeader`, `FormatCurrency`; used gradients & hardcoded hex | Rebuilt full Phase 2 primitive suite with semantic tokens, Lucide icons, WCAG AA focus rings, `tabular-nums`, lighter currency symbol weight, and preserved all existing exports/contracts | B | done |
| 5 | `components/admin/ConfirmDialog.tsx` | component | Hardcoded dark overlay, custom modal classes | Restyled with semantic icon badge, token surfaces, `shadow-popover`, Lucide icons, Esc/backdrop handling | B | done |
| 6 | `components/admin/DataTable.tsx` | component | Inline SVGs, unicode `▲▼⇅`, basic pagination, raw `<select>` | 48px row height, sticky header, hover tint, no zebra, Lucide sort icons, `Skeleton` rows, `ErrorState` w/ retry, `EmptyState`, unified `Pagination` footer | B | done |
| 7 | `components/admin/Drawer.tsx` | component | Inline close SVG, heavy `shadow-2xl` | Restyled with `shadow-popover`, Lucide `X`, token borders & focus ring | B | done |
| 8 | `components/admin/FormField.tsx` | component | Only thin `Field`/`Switch` wrappers | Added `SettingsSection` (left title/helper, right fields + footer) while keeping `FormField` & `SwitchField` contracts | B | done |
| 9 | `components/admin/Toast.tsx` | component | Inline close SVG, arbitrary dark shadow | Restyled with semantic status icon badges, `shadow-popover`, Lucide `X` | B | done |
| 10 | `components/portal/PortalShell.tsx` | layout (new) | *(Eliminates shell duplication between Admin & Partner)* | Created shared Phase 3 shell: 264px collapsible sidebar to 72px icon rail, section labels, `primary-50` active state + icon tile, 64px top bar with breadcrumb, `⌘K` quick-jump modal, theme toggle, notifications & avatar dropdowns, mobile overlay drawer | C | done |
| 11 | `components/admin/AdminShell.tsx` | layout | Fixed 256px sidebar, gradient active pill, inline SVGs, no collapse/search | Migrated to `PortalShell` with grouped Admin nav sections (`Overview`, `Operations`, `Automation`, footer `Settings`) | C | done |
| 12 | `components/partner/PartnerShell.tsx` | layout | Duplicated `AdminShell`, gradient active pill, no collapse/search | Migrated to `PortalShell` with grouped Partner nav sections (`Overview`, `Channels & Page`, footer `Settings`) and preserved `autodm` visibility logic | C | done |
| 13 | `app/admin/layout.tsx` | layout | Basic auth wrapper | Aligned `.portal-theme` & fallback surface tokens | C | done |
| 14 | `app/partner/portal/layout.tsx` | layout | Server wrapper passing partner props to `PartnerShell` | Reviewed: props contract preserved intact | C | reviewed – no change |
| 15 | `app/autodm/(app)/layout.tsx` | layout | Extra `max-w-6xl` wrapper nested inside shell | Aligned fluid gutter container inside `PartnerShell` | C | done |
| 16 | `components/partner/ChannelConnect.tsx` | component | Hardcoded `#c48a14` warning text | Replaced with semantic `warn` and `down` token banners | D | done |
| 17 | `components/partner/ContactEditor.tsx` | component | Square borders, raw OTP input, unstyled status text | Applied `rounded-xl` cards, `Badge` status pills, clean OTP box & Lucide icons | D | done |
| 18 | `components/partner/ContactFields.tsx` | component | Ad-hoc select/input heights & borders | Aligned `PhoneInput` heights (`h-10`), `rounded-lg`, focus rings & error border tokens | D | done |
| 19 | `components/revenue/PartnerRevenueView.tsx` | component | Old `StatTile` grid, plain empty text, arbitrary px sizes | 4 KPI bento cards with icons, `CardHeader` on tables, 48px rows, `EmptyState`, `FormatCurrency`, Admin back link | D | done |
| 20 | `app/admin/payments/RevenueRulesCard.tsx` | component | Ad-hoc `dateCls` inputs, `text-[11px]` labels | Restyled with `CardHeader`, `DatePickerTrigger`, `Switch`, and token panels | D | done |
| 21 | `app/partner/portal/PortalClient.tsx` | component | `ShareLinkCard` used manual anchor styling | Restyled with soft-blue Copy button, secondary Open/Shuffle buttons, link icon tile | D | done |
| 22 | `app/partner/portal/OnboardingCard.tsx` | component | Sharp-cornered panels mixed with pill buttons | Re-laid out as Phase 4 workflow stepper card with `Progress` bar, blue connector lines, rounded step nodes, semantic status panels | D | done |
| 23 | `components/portal/PortalCharts.tsx` | chart (new) | *(No chart library; charts were raw divs)* | Created `PortalBarChart`, `PortalAreaChart` (20%→0% blue gradient fill + crosshair + dark tooltip), and `PortalStackedBarChart` with dashed gridlines, 12px tabular ticks, and bottom dot legend | F | done |
| 24 | `app/admin/page.tsx` | page/chart | Flat 4 KPI cards, basic div chart, `bg-blue-500`/`bg-amber-500`, no skeleton/error states | Re-laid out as 12-col Finlytics-inspired bento grid: 3 stacked KPI cards + primary `PortalBarChart` card, 2-col `PortalAreaChart` + `MultiSegmentProgress` status breakdown, Top Partners & Demographics row, with `Skeleton`/`EmptyState`/`ErrorState` | E + F | done |
| 25 | `app/admin/leads/page.tsx` | page | Hardcoded `blue-500`/`amber-500`, inline SVGs, raw inputs, plain loading text, no error state | Re-laid out with `PageHeader` + soft-blue Export Data button, `SearchInput` + `NativeSelect` + `DatePickerTrigger` filter bar, selection bar, 48px table + mobile cards, `Drawer` details, `Skeleton`/`EmptyState`/`ErrorState` | E | done |
| 26 | `app/admin/partners/page.tsx` | page | Inline SVGs, hardcoded `#f2b33d`/`#c48a14`/`#3b36e0`/`#0f1120`/`text-gray-500`, custom toggles, plain loading text | Re-laid out with KPI bento strip, `Switch` primitive, semantic `Badge` onboarding chips, 48px table + mobile cards, Drawer with `Settings`-style cards, `Skeleton`/`EmptyState`/`ErrorState` | E | done |
| 27 | `app/admin/partners/[id]/revenue/page.tsx` | page | No breadcrumb back to Partners | Added `Breadcrumb` navigation above `PartnerRevenueView` | E | done |
| 28 | `app/admin/payments/page.tsx` | page | Wrapper with `max-w-7xl` | Aligned fluid container gutters with shell | E | done |
| 29 | `app/admin/payments/PaymentsClient.tsx` | page | Ad-hoc `selectCls`/`dateCls`, `window.location.href` lint warning | Restyled filter bar with primitives, soft-blue Export Data, 4 KPI tiles with icons, updated `DataTable`, `router.push` | E | done |
| 30 | `app/admin/performance/page.tsx` | page | Server redirect to `/admin/partners` | No UI markup rendered | E | reviewed – no change |
| 31 | `app/admin/webhooks/page.tsx` | page | Plain `Loading…` & empty text, no error state, ad-hoc `selectCls` | Restyled create card, 4-metric strip per hook, copyable URL/secret controls, `Skeleton`/`EmptyState`/`ErrorState` | E | done |
| 32 | `app/admin/telegram/page.tsx` | page | Custom tabs, ad-hoc `selectCls`, plain loading text, no error state | Upgraded to `Tabs`, `CardHeader`, `Checkbox`, `NativeSelect`, `DatePickerTrigger`, `SearchInput`, `Pagination`, `Skeleton`/`EmptyState`/`ErrorState` | E | done |
| 33 | `app/admin/settings/page.tsx` | page | Long flat cards, hardcoded `#0f766e`, raw checkboxes/textareas, no error state | Re-laid out per Phase 4 Settings pattern: sticky left sub-nav + `SettingsSection` cards, `Checkbox`/`Textarea` primitives, `Skeleton`/`ErrorState` | E | done |
| 34 | `app/admin/autodm/page.tsx` | page | `max-w-5xl` wrapper | Aligned fluid container gutters with shell | E | done |
| 35 | `app/partner/portal/page.tsx` | page | Square matrix grid, `#f2b33d` bell icon, plain empty text, `Date.now()` ESLint error | Re-laid out into 12-col bento KPI sections + `ShareLinkCard` + `OnboardingCard` + 48px Recent Leads table w/ `EmptyState`; fixed `Date.now()` purity | E | done |
| 36 | `app/partner/portal/leads/page.tsx` | page | `max-w-6xl` wrapper | Aligned fluid container gutters with shell | E | done |
| 37 | `app/partner/portal/leads/LeadsClient.tsx` | page | Ad-hoc `selectCls`, `window.location.href` lint warning | Restyled filter bar with `SearchInput`/`NativeSelect`/`DatePickerTrigger`, soft-blue Export Data, updated `DataTable`, `router.push` | E | done |
| 38 | `app/partner/portal/revenue/page.tsx` | page | Server wrapper calling `PartnerRevenueView` | Reviewed: inherits redesigned `PartnerRevenueView` | E | reviewed – no change |
| 39 | `app/partner/portal/my-page/page.tsx` | page | Wrapper for `ShareLinkCard` & `MyPageForm` | Aligned container spacing & `DEFAULT_LANDING_ACCENT` constant | E | done |
| 40 | `app/partner/portal/my-page/MyPageForm.tsx` | page | Single flat form card, unused eslint directive | Re-laid out with `SettingsSection` cards (`Profile & Copy`, `Community Links & Branding`) + `LANDING_ACCENT_PRESETS` | E | done |
| 41 | `app/partner/portal/telegram/page.tsx` | page | Wrapper for `TelegramClient` | Aligned fluid container spacing | E | done |
| 42 | `app/partner/portal/telegram/TelegramClient.tsx` | page | Custom inline switch, stacked cards, inconsistent table styling | 2-column bento for Channels + Message Style, `Switch` primitive, `CardHeader`, 48px History table, semantic `PendingCard` actions | E | done |
| 43 | `app/partner/portal/account/page.tsx` | page | Loose stacked cards | Re-laid out with `SettingsSection` cards | E | done |
| 44 | `app/partner/portal/account/PasswordForm.tsx` | page | Basic card form | Migrated to `SettingsSection` layout | E | done |
| 45 | `app/partner/portal/account/SettingsForm.tsx` | page | Basic card form | Migrated to `SettingsSection` layout | E | done |
| 46 | `app/autodm/(app)/page.tsx` | page | Wrapper for `Overview` | Reviewed: delegates to redesigned `Overview` inside updated `AutoDmLayout` | E | reviewed – no change |
| 47 | `app/autodm/(app)/automations/page.tsx` | page | Wrapper for `AutomationsList` | Reviewed: delegates to redesigned `AutomationsList` | E | reviewed – no change |
| 48 | `app/autodm/(app)/automations/new/page.tsx` | page | Lacked breadcrumb | Added `Breadcrumb` above `PageHeader` & `AutomationForm` | E | done |
| 49 | `app/autodm/(app)/automations/[id]/edit/page.tsx` | page | Lacked breadcrumb | Added `Breadcrumb` above `PageHeader` & `AutomationForm` | E | done |
| 50 | `app/autodm/(app)/analytics/page.tsx` | page | Wrapper for `AnalyticsView` | Reviewed: delegates to redesigned `AnalyticsView` | E | reviewed – no change |
| 51 | `app/autodm/(app)/conversations/page.tsx` | page | Wrapper for `ConversationsView` | Reviewed: delegates to redesigned `ConversationsView` | E | reviewed – no change |
| 52 | `app/autodm/(app)/leads/page.tsx` | page | Wrapper for `LeadsView` | Reviewed: delegates to redesigned `LeadsView` | E | reviewed – no change |
| 53 | `app/autodm/(app)/connected/page.tsx` | page | Plain links on card | Restyled status icon badge & `Button` CTAs | E | done |
| 54 | `app/autodm/(app)/error/page.tsx` | page | Plain links & manual button styling | Restyled error icon badge & `Button` CTAs | E | done |
| 55 | `autodm/ui/AdminConsole.tsx` | component | Custom pill tabs, ad-hoc selects, plain empty states, no error states | Upgraded to `Tabs`, `Switch`, `NativeSelect`, `DatePickerTrigger`, `Pagination`, `StatTile`, `Skeleton`, `EmptyState`, `ErrorState` | E | done |
| 56 | `autodm/ui/AutomationForm.tsx` | component | 5 emojis (`👇📩🙌✓✗`), ad-hoc selects, hook warning | Removed all emojis (replaced with Lucide icons & clean text), `.portal-canvas-dots` DM preview card, updated stepper & `NativeSelect`, fixed hook dependencies | E | done |
| 57 | `autodm/ui/AutomationsList.tsx` | component | Plain list cards, no error state | Added `.portal-canvas-dots` flow backdrop, trigger→action badges, status dots, `ErrorState` w/ retry & `EmptyState` w/ CTA | E | done |
| 58 | `autodm/ui/Overview.tsx` | component | ESLint errors (`<a>` to `/api/autodm/...`, `Date.now()` in render) | Fixed ESLint errors (`Link` + effect-populated timestamp), bento rule cards, account cards w/ `Avatar` & semantic banners, `ErrorState` w/ retry | E | done |
| 59 | `autodm/ui/DataViews.tsx` | component/chart | Raw div bar chart w/ no gridlines/tooltip/legend; basic split view & filters | Upgraded `AnalyticsView` with `SegmentedControl`, 6 KPI `StatTile`s, `PortalStackedBarChart`, 48px automation table; upgraded `LeadsView` & `ConversationsView` | E + F | done |
| 60 | `app/admin/login/page.tsx` | auth | Purple `f-blob` blobs, `OS` gradient tile instead of logo | Centered card on cool slate `bg-bg`, `SiteLogo`, brand blue CTA & badge, Lucide theme toggle | G | done |
| 61 | `app/partner/login/page.tsx` | auth | Server wrapper for `PartnerLoginForm` | Reviewed: delegates to redesigned `PartnerLoginForm` | G | reviewed – no change |
| 62 | `app/partner/login/PartnerLoginForm.tsx` | auth | Missing `SiteLogo`, heavy `shadow-2xl`, `rounded-3xl` | Centered card matching `admin/login` with `SiteLogo`, brand blue CTA & links, Lucide theme toggle | G | done |

---

## 4. "Needs Decision" Items

- **Partner Landing Page Color Presets (`lib/theme-utils.ts`):** `DEFAULT_LANDING_ACCENT` (`#3b36e0`) and `LANDING_ACCENT_PRESETS` represent partner-configurable colors for *public landing pages* (which are outside portal scope), not portal chrome. Retained as data constants in `lib/theme-utils.ts` so existing partner theme behavior is 100% preserved.
- **Native `window.confirm` / `window.prompt` in `AdminConsole.tsx`, `AutomationsList.tsx`, `Overview.tsx`, `app/admin/leads/page.tsx` (bulk delete), and `app/admin/webhooks/page.tsx` (rename):** Retained existing confirm/prompt handlers where replacing with async React modal state would require altering imperative handler flows; all primary destructive actions (`Partners`, `Leads` single delete, `Webhooks` delete/rotate/disable, `Telegram` disconnect/broadcast) already use `ConfirmDialog`.
