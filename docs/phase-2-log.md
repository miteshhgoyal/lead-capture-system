# Phase 2 Log — Pro Components & Section Variants

## Groups Completed
1. **Group 1 (Headlines + Backdrops)**: `RotatingOutcomeWord`, `ProximityWeightHeadline`, `BlueprintHeadlineFrame`, `RotatingClassSeal`, `EditorialSerifHeadline`, `HeroHeadline` + 5 CSS/SVG backdrops (`graph-paper`, `ruled-paper`, `blueprint`, `topographic`, `dot-matrix`).
2. **Group 2 (Hero Visuals & Lazy Heavy Island)**: `ModuleCardDeck`, `OrbitCardRing`, `ScrollExpandFrame` (with `lib/page-builder/video.ts`), `WorkshopTicketPass`, `AsciiMonogramAccent` + lazy `AsciiMonogramCanvas`.
3. **Group 3 (Proof & Trust)**: `TestimonialReactions`, `HelpfulToggle`, `DeliverablesStack` (all with zero fabricated counters/stats).
4. **Group 4 (Learning Widgets & Ambient)**: `SyllabusCoverageMeter`, `SkillMixChart`, `CourseCompareSwap`, `OutcomeChecklistDeck`, `DisciplineCurveCard`, `CurvedOutcomeMarquee`, `KeywordCascade`, `ScrollRulerProgress`.
5. **Group 5 (ProLeadForm + 23 Section Variants)**: `ProLeadForm` (2-step UX wired against existing `/api/leads`) + `navbar_pro1..2`, `hero_pro1..3`, `features_pro1..2`, `steps_pro1..2`, `mentor_pro1..2`, `stats_pro1..2`, `testimonials_pro1..2`, `offer_pro1..2`, `faq_pro1..2`, `cta_pro1..2`, `footer_pro1..2`, registered via `PRO_SECTION_VARIANTS` without altering legacy `SECTION_VARIANTS`.

## Visual Review & Fixes
- Captured `/dev/library` Playwright screenshots in `docs/screenshots/phase-2/` across `1440px` and `375px` in both `light` and `dark` themes (`scrollWidth === innerWidth`, zero horizontal overflow).
- **Fixed**: `ScrollExpandFrame` previously used up to `8%` horizontal `clip-path: inset(...)` with standard padding (`p-5 sm:p-8`), which clipped leading characters of headings when unscrolled (`eased = 0`). Reduced max horizontal inset to `5%` and gave the inner poster container `px-[8%] sm:px-[10%]` safe horizontal padding so headings stay unclipped at every scroll position.
- **Fixed**: `ProLibraryPreview` Group 5 stage now passes non-preview mode so `ProLeadForm` is visible in split/stacked heroes, and uses clean educational `stats` copy rather than legacy simulated counters.
