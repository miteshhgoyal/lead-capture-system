# Generator v2 Architecture

Generator v2 replaces the single-pass blind shuffle with a deterministic, constraint-solved pipeline:
**Brief & Archetype -> Art Direction -> Variant Axes -> Rhythm Template -> Slot Constraint Solver -> Copy Resolution**.

## 1. Brief and Archetype Model (`lib/page-builder/types.ts`)
Pages target one of six archetypes:
- `webinar`: High-intent live sessions with configurable 8-field registration (`ctaMode: "form"`).
- `dev-tool`: Developer CLI / SDK pages with email release capture (`ctaMode: "email"`).
- `consumer-app`: Local-first/mobile apps with direct invite links (`ctaMode: "email"`).
- `portfolio`: Independent design & engineering practices (`ctaMode: "button"`).
- `local-service`: Metro trades & repair crews with flat-rate callouts (`ctaMode: "call"`).
- `editorial-luxury`: Small-batch ateliers and physical editions (`ctaMode: "button"`).

`generatePartnerPage(partner, options)` defaults `archetype` to `"webinar"` so all existing partner workflows and `/api/leads` contracts remain intact.

## 2. Art Direction Layer (`lib/page-builder/art-direction.ts`, `styles.ts`, `theme.ts`)
Before any section variant is selected, `pickArtDirection()` resolves an `ArtDirectionSpec`:
- **12 Aesthetic Families** (including 4 dark-native families: `architectural-dark-grid`, `terminal-dark`, `cinema-dark`, `nocturne-atelier`, plus dual-mode `studio-minimal` and `cinema-stage`).
- **Unbundled Tokens**: Font pairing, palette recipe, surface (`solid | outline | glass | glow`), radius, button style, backdrop, and motion preset are sampled independently within each family's compatible pools rather than hard-locked to `styleId`.
- **Display Scale & Measure**: `displayScale` (`standard | large | oversized`) sets `--pro-display-size` up to `8.5rem` (rendering `>= 80px` at `1440px` for expressive archetypes) while `.pro-measure` constrains body copy to `50–56ch`.
- **Contrast & Accent Budget**: `accentSpend` keeps accent-colored elements low (`<= 8%` median), while `contrastPlan` guarantees at least one non-adjacent full-bleed inverted band (`data-band-inverted="true"`).

## 3. Component Variant System (`lib/page-builder/variants.ts`, `pro-registry.ts`)
Every Pro component and backdrop exposes multiple orthogonal visual axes (79 exposed axes in total).
- Each component declares its `weight` (`light | medium | heavy`), `footprint` (`inline | section | bleed`), `attention` (`quiet | normal | moment`), global `unique` lock, and capability `needs` (`variableFont`, `pointer`).
- **Adding a component or axis**:
  1. Add/extend the entry in `COMPONENT_VARIANT_SPECS` (`lib/page-builder/variants.ts`) with a `defaultValue` matching the baseline visual.
  2. Read resolved axes in React components via `resolveVariant(componentId, ctx.variantConfig)`.
  3. Register structural rules or conflict tags in `PRO_REGISTRY` / `STRUCTURAL_META_OVERRIDES` (`lib/page-builder/pro-registry.ts`).
- **Interactive layouts** (`components/landing/pro/sections/*-interactive.tsx`, listed in `INTERACTIVE` in `pro-registry.ts`): 30 layouts built on `interactive/live.tsx`.
  - `LiveField` / `PixelSurface` paint React Bits canvases in the page's own theme colours; `useScrollVar` writes scroll progress to `--p`, and styles must read `var(--p, 1)` so the finished state shows without JavaScript or with reduced motion.
  - Put `data-gsap-skip` on any part that sets its own transforms, or the page-wide GSAP pass will clear them.
  - The shuffle goes straight to an interactive layout 35% of the time per section and uses at most one `canvas` layout per page. The picker lists them in their own group, for every style.
  - Keep them distinct from the site's own landing page: no light beam, phone, ribbons, floating glass cards or handwriting.

## 4. Rhythm Grammar & Solver Rules (`lib/page-builder/rhythm.ts`, `compatibility.ts`, `generate.ts`)
Each archetype defines 6 curated `SkeletonTemplate` sequences (36 total) varying band height (`compact | standard | tall | bleed`). `generateProPartnerPage()` solves slots in up to 64 deterministic attempts and verifies via `validatePage()`:
1. **Attention Budget**: Max 1 `"heroic"` moment in the above-fold hero viewport; when `hero_pro2` or `hero_pro4` conflicts with a heroic headline treatment, the solver re-draws a calmer headline rather than dropping the visual deck/ring. No two heavy or moment sections are adjacent.
2. **Single Marquee Limit**: At most one marquee across `hero_pro5`, `cta_pro3`, and `footer_pro2` (enforced in both solver and renderer).
3. **Global Uniqueness**: `ScrollExpandFrame`, `OrbitCardRing`, `ModuleCardDeck`, `WorkshopTicketPass`, `DeliverablesStack`, `FlashcardReviewDeck`, `MentorStickerBoard`, and `AsciiMonogram` appear at most once per page. `ScrollExpandFrame` never appears in the first two sections or alongside a hero deck/ring.
4. **Inverted Contrast & Cadence**: At least 1 full-bleed inverted band per page, never two adjacent, and never three identical rhythm heights in a row.
5. **Pair Rules & Variable Fonts**: `ProximityWeightHeadline` requires a variable `wght` font (`SerifDm` excluded); `AsciiMonogram` never pairs with `graph-paper`, `blueprint`, or `grid` backdrops; `WarpHeadline` never pairs with `hero_pro2` / `hero_pro4`; two chart bands (`features_pro2` and `stats_pro1`) cannot sit adjacent.
6. **Clean Headers & Density**: `ProBandHeader` renders numbered indices only on sequential `steps` sections, and Pro sections favor 1px hairlines over stacked drop shadows.

## 5. Persistence & Legacy Compatibility
- `themeConfig` and top-level Partner/SiteSettings fields persist `seed`, `archetype`, `templateId`, `artDirection`, and `variantConfig`. Same seed always reproduces the same configuration.
- Persisted pages missing `variantConfig` or `artDirection` render cleanly through `resolveVariant()` defaults and `LEGACY_SECTION_ORDER` compatibility, keeping `legacy-compat` baseline SSR byte-identical.

## 6. Automated Verification (`scripts/verify-generator.ts`, `scripts/verify-render.mjs`)
- `pnpm verify:generator`: 200 seeds x 6 archetypes (1,200 pages), enforcing `validatePage()`, copy-lint cleanliness (`lib/page-builder/copy-lint.ts`), `>= 40` axes, `>= 6` hero mechanisms/archetype, `>= 150/200` distinct combos, `>= 25%` dark overall (`>= 40%` for `dev-tool` & `editorial-luxury`), and determinism.
- `pnpm verify:render`: Playwright headless Chromium across 25 pages at `1440px` and `390px` inside an OS temp dir, enforcing zero console errors, zero 390px overflow, zero banned strings, no `.pro-sheen` / `#lead-form` collision, `>= 60%` expressive H1 `>= 80px`, median accent share `<= 8%`, median cards `<= 10`, median shadows `<= 12`, `>= 90%` inverted bands, and `>= 80%` mobile height `<= 7000px`.
