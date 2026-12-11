# Phase 5 Log — QA Matrix, Accessibility, Lighthouse & Dynamic Samples Wiring

## Dynamic Integration Verification (All 21 `samples.txt` References)
- Added **`WarpHeadline`** (`headline_warp`, adapted from `WarpText` with real DOM `<h1>` + perspective wave hover + SVG wave underline), bringing adapted coverage to **21/21 references** in `samples.txt`.
- Wired remaining Pro components into live layout section variants (`components/landing/pro/sections/`):
  - `HeroPro4` (`hero_pro4`) + `TestimonialsPro3` (`testimonials_pro3`) wire `OrbitCardRing` (`Carousel`).
  - `MentorPro3` (`mentor_pro3`) wires lazy desktop-only `AsciiMonogramAccent` (`ASCIIText`) below the fold with static CSS fallback.
  - `StatsPro2` (`stats_pro2`) wires `RollingDigits`.
  - Added `components/landing/pro/index.ts` barrel export and integrated all 32 Pro variants into `/dev/layouts` (`LayoutsPreview.tsx`) alongside `/dev/library`.
- **Expanded Sample & Inspiration Additions**:
  - Added 6 more education-fitted widgets/proof components (`ElasticTopicPills`, `FlashcardReviewDeck`, `BeforeAfterFrameworkReveal`, `SessionAgendaTimeline`, `MentorStickerBoard`, `WorkflowToolsMarquee`) and wired them dynamically into 6 additional Pro section variants (`hero_pro5`, `features_pro3`, `steps_pro3`, `offer_pro3`, `faq_pro3`, `cta_pro3`), bringing total registry entries to 66 (7 styles, 32 Pro section variants, 34 component/backdrop/headline entries).
  - Re-verified `pnpm test`: 288/288 pass across 29 suites (0 failures), `tsc --noEmit`: 0 errors, `eslint` on touched files: 0 errors, `pnpm build`: exit 0.

## Playwright + `axe-core` Matrix (`docs/qa-report.json` & `docs/screenshots/phase-5/`)
Ran against a production `next start` server seeded in isolated local MongoDB (`mongodb://127.0.0.1:27017/fcl_pro_qa`) with `ENABLE_PRO_LIBRARY=true` (local QA database dropped on exit; `.env` / production untouched):
- **36 viewport/theme/color runs**: 7 curated styles × (`375px` & `1440px`) × (`light` & `dark`) + extra color runs (`#004fec`, `#fef08a`, `#0a0a0a`).
- **Found & Fixed before final pass**:
  1. `RollingDigits` previously placed `aria-label` on a generic `<span>` (`aria-prohibited-attr`); replaced with `<span className="sr-only">`.
  2. `theme.ts` previously emitted `--accent*` inline alongside `--accent-light*`/`--accent-dark*`, overriding `.dark [data-pro-theme="true"]`; removed inline `--accent*` so CSS light/dark token switching applies properly.
  3. `[data-btn="outline"] .rt-btn` now uses `var(--accent-text, var(--accent))`, `contrast.ts` raised `accentText` threshold to `5.2:1`, and `[data-pro-theme="true"]` scoped `--faint` & `.bg-accent/10.text-accent` colors in `app/globals.css` (without altering legacy HTML).
  4. Extracted `lib/validation/lead-client.ts` and dynamic-imported `PartnerSignupForm` in `ui.tsx`, removing the `30.10 KB` gzip `zod` runtime from `/[slug]` landing bundles.
- **Re-run results (`docs/qa-report.json`)**:
  - `overflowFailures`: **0 / 36**
  - `pageErrorFailures`: **0 / 36**
  - `axeViolations` (WCAG 2.0/2.1 AA): **0 / 36**
  - Live HTTP auth checks on `/api/partner/page/section-{shuffle,choose}` & `/api/admin/partners/.../section-{shuffle,choose}`: **401** on all 4 unauthenticated requests.

## Bundle & Lighthouse Mobile (Real `/[slug]` Routes in `fcl_pro_qa`)
- **Client JS gzip** (`/qa-editorial-journal`): **`187.50 KB`** total across 20 chunks (`117.26 KB` Next/React runtime in top 2 framework chunks `1e_lsumwlmy7z.js` + `1pfx83c0wvlx4.js`; remainder includes shared UI, Lucide icons, and Pro landing interactive modules — down from `235.38 KB` prior to Zod removal).
- **Lighthouse Mobile**:
  - `qa-editorial-journal`: Performance **99**, Accessibility **99**, LCP **828 ms**, CLS **0**, TBT **124 ms**.
  - `qa-terminal-blueprint`: Performance **99**, Accessibility **99**, LCP **828 ms**, CLS **0**, TBT **110 ms**.
  - `qa-cinema-stage`: Performance **97**, Accessibility **99**, LCP **862 ms**, CLS **0**, TBT **191 ms**.
