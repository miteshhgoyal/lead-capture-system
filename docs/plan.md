# Pro Component & Variant Library — Architecture Plan

## 1. Flag & Backward-Compatibility Strategy
- **Feature Flag**: `ENABLE_PRO_LIBRARY` (env `ENABLE_PRO_LIBRARY=true`, read server-side via `isProLibraryEnabled()` in `lib/page-builder/flags.ts`; default `false`).
- **Flag OFF**: Exact legacy behavior everywhere — `generatePartnerPage`, `/api/partner/shuffle`, portal UI, and `/[slug]` render identically to `master`.
- **Flag ON**:
  - Existing saved partners keep rendering pixel-identically (their `layoutConfig`, `themeConfig`, `contentConfig`, `sectionOrder` have no `styleId` and use existing variant IDs `section_1..12`).
  - Newly generated pages (or pages regenerated with pro mode / style selection) receive a `styleId` and draw from the pro component/variant registry under the Taste System rules.
  - All new fields on `Partner` (`themeConfig.styleId`, `themeConfig.fontPairing`, `themeConfig.headlineTreatment`, `themeConfig.motionPreset`, `sectionHistory`, `lockedSections`, `introVideoUrl`, `socialLinks`) are **optional**.

---

## 2. Coherent Style System (7 Styles)

Every page generated under the pro library belongs to **one** coherent `StyleSpec`:

| Style ID | Mood Tags | Default Niches | Type Pairing (max 2 families, `next/font`) | Backdrop | Surface | Button | Radius | Motion Preset |
|---|---|---|---|---|---|---|---|---|
| `editorial-journal` | `editorial`, `warm` | `general`, `design`, `exams` | `Fraunces` + `Plus Jakarta Sans` | `ruled-paper` | `outline` | `outline` | `sharp` | `editorial-calm` |
| `studio-minimal` | `minimal`, `editorial` | `design`, `coding`, `creator` | `Inter` + `Inter Tight` | `dots` | `solid` | `solid` | `soft` | `crisp-minimal` |
| `terminal-blueprint` | `technical`, `minimal` | `coding`, `trading`, `exams` | `Space Grotesk` + `IBM Plex Mono` | `blueprint` | `outline` | `solid` | `sharp` | `technical-snap` |
| `cinema-stage` | `cinematic`, `bold` | `creator`, `trading`, `design` | `Syne` + `Inter` | `topographic` | `glass` | `gradient` | `round` | `cinematic-rise` |
| `warm-atelier` | `warm`, `editorial` | `creator`, `general`, `exams` | `Instrument Serif` + `DM Sans` | `dot-matrix` | `solid` | `pill` | `round` | `warm-glide` |
| `bold-campus` | `bold`, `playful` | `exams`, `creator`, `general` | `Bricolage Grotesque` + `Inter` | `grid` | `glow` | `pill` | `round` | `spring-snappy` |
| `interactive-lab` | `playful`, `technical` | `coding`, `trading`, `design` | `Plus Jakarta Sans` + `JetBrains Mono` | `graph-paper` | `solid` | `solid` | `soft` | `spring-snappy` |

### Type Pairings (`next/font/google`, max 2 per page, only active loaded)
- `inter-tight` (default/legacy): `Inter` + `Inter Tight` (already in `app/layout.tsx`)
- `fraunces-jakarta`: `Fraunces` (display) + `Plus Jakarta Sans` (body)
- `space-mono`: `Space Grotesk` (display) + `IBM Plex Mono` (mono/eyebrows)
- `syne-inter`: `Syne` (display) + `Inter` (body)
- `serif-dm`: `Instrument Serif` (display) + `DM Sans` (body)
- `bricolage-inter`: `Bricolage Grotesque` (display) + `Inter` (body)
- `jakarta-jetbrains`: `Plus Jakarta Sans` (body/display) + `JetBrains Mono` (code/metrics)

Each pairing lives in its own module under `lib/page-builder/fonts/` so only the pairing referenced by a rendered page is mounted and loaded.

### Palette & Contrast Guard (`lib/page-builder/contrast.ts`)
- Partner supplies a single `primaryColor`.
- `ensureAccessibleBrandTokens(primaryColor, mode: "light" | "dark")` preserves hue (`hexToHsl`) and adjusts lightness so:
  - `--accent-text` on `--bg` / `--card` achieves **$\ge 4.5:1$** WCAG AA text contrast.
  - `--accent` UI surface (buttons/borders) achieves **$\ge 3.0:1$** against `--bg` / `--card`, and `--accent-ink` achieves **$\ge 4.5:1$** on `--accent`.
  - Pale yellow (`#fef08a`), near-black (`#0a0a0a`), and vivid blue (`#004fec`) all pass both light and dark modes automatically.

---

## 3. New CSS/SVG Backdrops (Light + Dark)
Added alongside existing `BACKDROPS` (`blobs`, `aurora`, `grid`, `dots`, `beams`, `mesh`, `noise`):
1. `graph-paper` — Fine minor + major engineering grid; desktop `pointer: fine` radial accent highlight (`--mx`, `--my`), static on mobile/reduced-motion.
2. `ruled-paper` — Horizontal notebook lines + subtle vertical margin rule; zero JS.
3. `blueprint` — Technical dark/light blueprint crosshairs + dashed subgrid.
4. `topographic` — Seamless SVG contour lines in faint `--ink` / `--accent` tint.
5. `dot-matrix` — Crisp spaced dots with optional desktop cursor accent spotlight.

---

## 4. Motion Presets (`lib/page-builder/motion-presets.ts`)
- `editorial-calm`: subtle 10px rise, 520ms `cubic-bezier(0.22, 1, 0.36, 1)`, no hover lift.
- `crisp-minimal`: pure opacity + 6px glide, 360ms, zero blur, restrained.
- `technical-snap`: 280ms crisp ease-out, zero blur, snappy border accents.
- `cinematic-rise`: 680ms deep ease, subtle blur-to-sharp, `hoverLift: true`.
- `warm-glide`: 560ms soft curve, gentle lift, zero sharp corners.
- `spring-snappy`: lively overshoot curve `cubic-bezier(0.34, 1.4, 0.64, 1)`, `hoverLift: true`.
All presets collapse to instant visible state under `@media (prefers-reduced-motion: reduce)` and `animationStyle: "none"`.

---

## 5. Registry Schema & Compatibility Rules (`lib/page-builder/pro-registry.ts`)

Every component/variant entry declares:
```ts
export type MoodTag = "editorial" | "playful" | "technical" | "cinematic" | "minimal" | "warm" | "bold";
export type NicheTag = "trading" | "coding" | "exams" | "design" | "creator" | "general";
export type CostTier = "css" | "light-js" | "heavy";
export type MobileBehavior = "full" | "reduced" | "static-fallback";
export type RegistrySlot =
  | "hero-bg" | "hero-headline" | "hero-visual"
  | "features" | "steps" | "mentor" | "stats" | "proof" | "offer" | "faq" | "cta" | "footer" | "navbar"
  | "ambient";
```
Each entry includes: `id`, `slot`, `section` (optional `SectionKey`), `name`, `moods`, `niches`, `costTier`, `aboveFoldSafe`, `mobileBehavior`, `inspiredBy` (source file + what changed), `conflicts` (array of mutually-exclusive IDs/tags), `attentionLevel` (`"quiet" | "accent" | "heroic"`).

### Enforced Composition Rules (`checkPageCompatibility`)
1. **Single Style Coherence**: All chosen variants, backdrop, headline treatment, and motion preset must intersect the active `StyleSpec.moods`.
2. **At Most One Heavy Island Per Page**: `count(costTier === "heavy") <= 1`.
3. **Never Heavy Above Fold on Mobile**: Any `costTier === "heavy"` component must have `aboveFoldSafe: false` or `mobileBehavior: "static-fallback"` and lazy-load only on `(pointer: fine)` after idle.
4. **One Headline Treatment Only**: Exactly 0 or 1 active `hero-headline` treatment per page; never combine `headline_rotating` + `headline_proximity` + `headline_blueprint`.
5. **Max One Attention-Grabbing Effect Per Viewport**: Above-the-fold (`hero-bg` + `hero-headline` + `hero-visual`) cannot stack two `"heroic"` attention items or conflicting pairs (`ModuleCardDeck` + `OrbitCardRing`, `InteractivePaperGrid` + `Aurora`).
6. **Direct Conflict Matrix**: Mutual exclusions declared in `conflicts` are checked symmetrically.
7. **Contrast Guard**: Every theme config + `primaryColor` is validated via `contrast.ts` for $\ge 4.5:1$ text and $\ge 3:1$ UI.
8. **Restraint**: Styles like `studio-minimal` deliberately allow 0 animated headline treatments and plain CSS surfaces.

---

## 6. Pro Components & Section Variants (~30 items)

### Interactive & Visual Widgets (`components/landing/pro/`)
1. `RotatingOutcomeWord` (`hero-headline`, `light-js`)
2. `ProximityWeightHeadline` (`hero-headline`, `light-js`, desktop `pointer: fine` only)
3. `BlueprintHeadlineFrame` (`hero-headline`, `css`)
4. `RotatingClassSeal` (`hero-headline` / `offer`, `css`)
5. `EditorialSerifHeadline` (`hero-headline`, `css`)
6. `ModuleCardDeck` (`hero-visual`, `light-js`)
7. `OrbitCardRing` (`hero-visual` / `proof`, `light-js`)
8. `ScrollExpandFrame` (`hero-visual` / `mentor`, `light-js`, optional YouTube/Vimeo/Cloudinary poster)
9. `WorkshopTicketPass` (`hero-visual` / `offer`, `css`)
10. `AsciiMonogramAccent` (`hero-visual`, `heavy`, lazy desktop-only decorative WebGL2 + CSS fallback)
11. `TestimonialReactions` (`proof`, `light-js`, zero fake counts)
12. `HelpfulToggle` (`faq` / `proof`, `css`/`light-js`, zero fake counts)
13. `DeliverablesStack` (`offer` / `hero-visual`, `css`/`light-js`)
14. `SyllabusCoverageMeter` (`features` / `offer`, `light-js`)
15. `SkillMixChart` (`features` / `stats`, `light-js`)
16. `CourseCompareSwap` (`offer` / `features`, `light-js`)
17. `OutcomeChecklistDeck` (`steps` / `features`, `light-js`)
18. `DisciplineCurveCard` (`features` / `stats`, `light-js`)
19. `CurvedOutcomeMarquee` (`ambient` / `features`, `light-js`)
20. `KeywordCascade` (`features` / `ambient`, `light-js`, below fold)
21. `ScrollRulerProgress` (`navbar` / `ambient`, `light-js`)
22. `ProLeadForm` (2-step progressive disclosure against existing `/api/leads`)

### Pro Section Variants (integrated into `SECTION_VARIANTS` with `pro_*` IDs)
- `navbar_pro1` (editorial topbar + scroll ruler), `navbar_pro2` (minimal pill + compact CTA)
- `hero_pro1` (Editorial split + WorkshopTicketPass / ModuleCardDeck + ProLeadForm), `hero_pro2` (Interactive lab / blueprint split + RotatingOutcomeWord), `hero_pro3` (Cinema / warm showcase + ScrollExpandFrame / OrbitCardRing below fold)
- `features_pro1` (SyllabusCoverageMeter + feature breakdown), `features_pro2` (SkillMixChart + DisciplineCurveCard + KeywordCascade)
- `steps_pro1` (OutcomeChecklistDeck + step timeline), `steps_pro2` (Editorial numbered manifesto steps)
- `mentor_pro1` (Credential + intro-video ScrollExpandFrame + social links), `mentor_pro2` (Atelier split bio + calm quote)
- `stats_pro1` (Restrained editorial metric strip — only partner/real data or clean curriculum breakdown), `stats_pro2` (Interactive SkillMix breakdown)
- `testimonials_pro1` (Quotes + `TestimonialReactions`), `testimonials_pro2` (OrbitCardRing / editorial quote cards + `HelpfulToggle`)
- `offer_pro1` (CourseCompareSwap + DeliverablesStack), `offer_pro2` (Ticket Pass + syllabus checklist)
- `faq_pro1` (Accordion with progress rail + `HelpfulToggle`), `faq_pro2` (Two-column editorial Q&A)
- `cta_pro1` (Ticket Pass callout + RotatingClassSeal), `cta_pro2` (Minimal centered band)
- `footer_pro1` (Clean editorial footer + social links), `footer_pro2` (Compact technical footer + CurvedOutcomeMarquee)

---

## 7. Generator Plug-In (Two-Stage Seeded Draw)
- `generatePartnerPage(partner, options)`:
  - If `options.legacy` or `!isProLibraryEnabled()` (when `options.pro` is not explicitly true): runs **exact existing** `generatePartnerPage` logic unchanged.
  - When `isProLibraryEnabled()` (or `options.pro === true`):
    1. **Stage 1 (Art Direction)**: Seeded draw (`mulberry32`) selects an aesthetic family (`12` families in `styles.ts` including dark-native options) and unbundles palette, font pairing, light/dark surface, backdrop, button, radius, motion preset, display scale, density, and contrast plan (`lib/page-builder/art-direction.ts`).
    2. **Stage 2 (Rhythm & Constraint Solver)**: Selects a curated archetype skeleton template (`lib/page-builder/rhythm.ts`) and solves compatible section variants & component variant axes (`lib/page-builder/variants.ts`), with deterministic fallback (`lib/page-builder/generate.ts`).
    3. See `docs/generator-v2.md` for full v2 rules, copy-lint, and verification thresholds.

---

## 8. Partner & Admin Section Controls (Phase 4)
- **Section-only shuffle & Choose variant**:
  - `POST /api/partner/page/section-shuffle` and `POST /api/partner/page/section-choose` (and `/api/admin/partners/[id]/section-shuffle` & `section-choose`).
  - Excludes current variant + last 3 used variants in `sectionHistory[section]`.
  - Respects style compatibility; returns live preview payload before commit (or `mode: "preview" | "apply"`), supports Undo (`sectionHistory`), Reset to original, and Per-section lock (`lockedSections`).
  - Full-page `/api/partner/shuffle` respects `lockedSections` when enabled.
- **Style Picker, Testimonials (max 6), Intro Video URL (YouTube/Vimeo/Cloudinary), Social Links**:
  - Added to Partner Portal `MyPageForm` and Admin Partner Drawer, validated server-side with Zod.

---

## 9. Bundle Budget & Risks
- **Target**: `< 60 KB` gzip client JS for any landing page route (excluding Next/React framework).
- **Mitigations**:
  - Server-resolve all copy pools, registry metadata, and compatibility checks — zero pool/generator imports in client JS.
  - Dynamic `import()` for below-the-fold sections and lazy client island for `AsciiMonogramAccent` (desktop pointer-fine only).
  - Zero new heavy runtime dependencies (`framer-motion`, `gsap`, `ogl`, `matter-js` NOT installed).
- **Risks**:
  - `next/font/google` requires network during `next build` if fonts aren't cached, or static font fallback. We will test `pnpm build` early in Phase 1 to verify font loading works cleanly in this environment.
  - Contrast guard on extreme partner colors (pale yellow `#fef08a`, near-black `#0a0a0a`) across both light and dark modes requires distinct `--accent-text` vs `--accent` tokens; we will test all 3 colors in Playwright + unit tests.
