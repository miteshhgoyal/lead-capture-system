# Architecture Decisions (Pro Component Library)

1. **Zero external animation/physics/WebGL libraries (`framer-motion`, `gsap`, `ogl`, `matter-js`)**
   - *Question*: Should we install `motion`/`gsap`/`ogl`/`matter-js` to match the raw `samples.txt` imports?
   - *Choice*: No. Re-implement all kept mechanics using CSS, SVG, lightweight hand-written hooks (`useParkedSpring`, `usePointerDrag`, `useScrollProgress`), and raw WebGL2 for the single optional desktop-only `AsciiMonogramAccent`.
   - *Why*: Keeps client JS well under the 60 KB gzip target and avoids shipping unused physics/animation runtimes on mobile in-app browsers.
   - *How to change*: Any single heavy component can opt into an external dependency later via a lazy `next/dynamic` import without touching the registry interface.

2. **Feature flag `ENABLE_PRO_LIBRARY` (default off)**
   - *Question*: How should `ENABLE_PRO_LIBRARY` behave in server vs client code?
   - *Choice*: Read `process.env.ENABLE_PRO_LIBRARY === "true"` in a small helper `isProLibraryEnabled()` in `lib/page-builder/flags.ts` (and pass as a boolean prop from Server Components where client UI needs to toggle portal controls).
   - *Why*: Keeps env gating server-authoritative and prevents accidental activation when unset.
   - *How to change*: Flip `ENABLE_PRO_LIBRARY=true` in `.env` or change the default in `lib/page-builder/flags.ts`.

3. **Legacy baseline & `LeadForm` a11y split**
   - *Question*: Should `LeadForm` a11y fixes (`htmlFor`/`id`) alter legacy baseline HTML?
   - *Choice*: Keep `LandingPage` server/client split preserving exact DOM/classes for existing configs (`preview: true` baseline matches byte-for-byte), and apply clean `htmlFor`/`id`/`aria-describedby` a11y fixes on `LeadForm.tsx` (from `backup/phase0-and-expansion`) without changing form behavior or `/api/leads`.
   - *Why*: Satisfies both Hard Rule 1 (pixel-identical legacy pages) and Phase 1's explicit instruction to re-apply clean `LeadForm` a11y fixes.
   - *How to change*: Revert `LeadForm.tsx` diff if strict attribute-level equality on the form DOM itself were ever required.

4. **Progressive 2-step `ProLeadForm` against unmodified `/api/leads`**
   - *Question*: How to support a cleaner lead form (Name + Phone first, optional email / step-1 creation) when Hard Rule 10 forbids changing `/api/leads` or the `Lead` model?
   - *Choice*: Build `ProLeadForm` with a fast 2-step progressive UI (Step 1: Name + WhatsApp phone; Step 2: Email, Capital, Age, Profession, Country) that submits the complete payload to existing `POST /api/leads`. Document the optional-email / step-1 persistence API change as a proposed diff in `docs/proposed-leads-change.md`.
   - *Why*: Honors Hard Rule 10 strictly while giving pro pages a lower-friction step-1 UX.
   - *How to change*: Apply the diff in `docs/proposed-leads-change.md` once approved.

5. **Additive `pro_*` variant IDs instead of mutating `1..12`**
   - *Question*: How to name new pro section variants without breaking `VARIANT_COUNTS` or existing tests?
   - *Choice*: Keep `VARIANT_COUNTS` (`1..9` / `1..12`) untouched for legacy generation; register pro section variants with `pro_*` IDs (e.g. `hero_pro1`, `features_pro1`) in `PRO_SECTION_VARIANTS` and the unified `SECTION_VARIANTS` lookup.
   - *Why*: Guarantees existing `page-builder.test.ts` assertions and saved partner pages never shift or collide.
   - *How to change*: Merge or remap IDs via a migration script if ever retired.
