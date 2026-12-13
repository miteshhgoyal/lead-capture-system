import type { Archetype, MetaContent, SectionContentMap, CoreSectionKey } from "./types";

export interface ArchetypePoolEntry<T> {
  id: string;
  archetype: Exclude<Archetype, "webinar">;
  content: T;
}

type NonWebinarArchetype = Exclude<Archetype, "webinar">;

export const ARCHETYPE_CONTENT_POOLS: {
  [K in CoreSectionKey]: readonly ArchetypePoolEntry<SectionContentMap[K]>[];
} & {
  meta: readonly ArchetypePoolEntry<MetaContent>[];
} = {
  meta: [
    // dev-tool (2)
    { id: "v2_meta_devtool_1", archetype: "dev-tool", content: { title: "{{brand}} — Deterministic Build & Edge Runtime CLI", description: "Sub-5ms incremental builds, typed schemas, and reproducible artifact caching with zero external runtime dependencies." } },
    { id: "v2_meta_devtool_2", archetype: "dev-tool", content: { title: "{{brand}} — Fast Local Dev & Typed API SDK", description: "Compile TypeScript monorepos in milliseconds with inline diagnostics and hermetic CI verification." } },
    // consumer-app (2)
    { id: "v2_meta_app_1", archetype: "consumer-app", content: { title: "{{brand}} — Calm Daily Notes & Offline Sync", description: "Capture thoughts in two seconds across iOS, Android, and desktop with encrypted local-first storage." } },
    { id: "v2_meta_app_2", archetype: "consumer-app", content: { title: "{{brand}} — Private Habit Shelf & Quiet Reminders", description: "Organize mornings cleanly without notification clutter, ad tracking, or proprietary lock-in." } },
    // portfolio (2)
    { id: "v2_meta_port_1", archetype: "portfolio", content: { title: "{{brand}} — Design & Engineering Practice", description: "Selected web flagships, design systems, and frontend craft led directly by {{partnerName}}." } },
    { id: "v2_meta_port_2", archetype: "portfolio", content: { title: "{{brand}} — Principal Systems & Interface Studio", description: "Independent art direction and production TypeScript for teams shipping distinct digital products." } },
    // local-service (2)
    { id: "v2_meta_local_1", archetype: "local-service", content: { title: "{{brand}} — Same-Day Local Repair & Flat-Rate Service", description: "Licensed neighborhood technicians, upfront written estimates, and 24-month workmanship protection across the metro." } },
    { id: "v2_meta_local_2", archetype: "local-service", content: { title: "{{brand}} — Priority Neighborhood Dispatch & Maintenance", description: "Fast arrival, fully stocked vans, and clean on-site diagnostics from {{brand}}." } },
    // editorial-luxury (2)
    { id: "v2_meta_lux_1", archetype: "editorial-luxury", content: { title: "{{brand}} — Edition IV Small-Batch Objects", description: "Botanical hides, raw Belgian linen, and cast brass finished by hand in numbered studio batches." } },
    { id: "v2_meta_lux_2", archetype: "editorial-luxury", content: { title: "{{brand}} — Material Provenance & Atelier Goods", description: "Tactile everyday pieces made to deepen with patina and backed by lifetime workshop care." } },
  ],
  navbar: [
    { id: "v2_nav_devtool_1", archetype: "dev-tool", content: { ctaLabel: "Install CLI", links: { features: "Benchmarks", steps: "Workflow", mentor: "Architecture", offer: "Releases", testimonials: "Teams", faq: "Docs FAQ" } } },
    { id: "v2_nav_devtool_2", archetype: "dev-tool", content: { ctaLabel: "Get v2.8", links: { features: "Capabilities", steps: "Quickstart", mentor: "Engine", offer: "License", testimonials: "Adoption", faq: "FAQ" } } },
    { id: "v2_nav_app_1", archetype: "consumer-app", content: { ctaLabel: "Download App", links: { features: "Features", steps: "Daily Flow", mentor: "Privacy", offer: "Plans", testimonials: "Notes", faq: "FAQ" } } },
    { id: "v2_nav_app_2", archetype: "consumer-app", content: { ctaLabel: "Try Free", links: { features: "Experience", steps: "How It Syncs", mentor: "Security", offer: "Access", testimonials: "Reviews", faq: "Questions" } } },
    { id: "v2_nav_port_1", archetype: "portfolio", content: { ctaLabel: "Start Project", links: { features: "Capabilities", steps: "Process", mentor: "Principal", offer: "Scope", testimonials: "Clients", faq: "FAQ" } } },
    { id: "v2_nav_port_2", archetype: "portfolio", content: { ctaLabel: "Book Intro", links: { features: "Craft", steps: "Timeline", mentor: "Studio", offer: "Retainers", testimonials: "Notes", faq: "Details" } } },
    { id: "v2_nav_local_1", archetype: "local-service", content: { ctaLabel: "Book Visit", links: { features: "Services", steps: "How It Works", mentor: "Coverage", offer: "Rates", testimonials: "Neighbors", faq: "FAQ" } } },
    { id: "v2_nav_local_2", archetype: "local-service", content: { ctaLabel: "Call Dispatch", links: { features: "Repairs", steps: "Dispatch", mentor: "Warranty", offer: "Estimate", testimonials: "Reviews", faq: "Questions" } } },
    { id: "v2_nav_lux_1", archetype: "editorial-luxury", content: { ctaLabel: "Request Viewing", links: { features: "Materials", steps: "Atelier", mentor: "Provenance", offer: "Edition IV", testimonials: "Collectors", faq: "Care FAQ" } } },
    { id: "v2_nav_lux_2", archetype: "editorial-luxury", content: { ctaLabel: "Explore Edition", links: { features: "Craft", steps: "Making Of", mentor: "Founder", offer: "Collection", testimonials: "Patron Notes", faq: "Care" } } },
  ],
  hero: [
    // dev-tool (3)
    {
      id: "v2_hero_devtool_1",
      archetype: "dev-tool",
      content: {
        badge: "v2.8.4 Released · MIT Open Core",
        headline: "Ship Verified Builds In Milliseconds.",
        subheadline: "One standalone binary replaces fragile bundler chains. Content-hashed caching, strict TypeScript checks, and deterministic outputs out of the box.",
        mobileCta: "Copy Install Command",
        highlights: [
          { icon: "zap", title: "1.4ms Incremental Rebuild", body: "Edge graph invalidates only edited leaves" },
          { icon: "lock", title: "Zero External Runtime Deps", body: "Single native executable, zero postinstall" },
          { icon: "chart", title: "Inline Trace Flamegraphs", body: "Spot slow plugins right in terminal output" },
          { icon: "target", title: "Strict Schema Contracts", body: "Shared validation across server and client" },
        ],
      },
    },
    {
      id: "v2_hero_devtool_2",
      archetype: "dev-tool",
      content: {
        badge: "Changelog v2.8 · Native Typecheck",
        headline: "Local-First Tooling Without Config Fatigue.",
        subheadline: "Run `npx {{brand}} init` in any monorepo and cut CI cycle times cleanly without maintaining five config files.",
        mobileCta: "Request Preview Token",
        highlights: [
          { icon: "book", title: "Monorepo Native", body: "Auto-discovers workspaces without aliases" },
          { icon: "shield", title: "Signed Manifests", body: "SHA-256 verification before deploy" },
          { icon: "zap", title: "Remote Build Cache", body: "Share warm artifacts across team CI" },
          { icon: "users", title: "Zero Lock-In", body: "Standard ESM + clean source maps emitted" },
        ],
      },
    },
    {
      id: "v2_hero_devtool_3",
      archetype: "dev-tool",
      content: {
        badge: "Rust + TypeScript · Open Benchmark",
        headline: "Compile Faster. Debug With Clarity.",
        subheadline: "Built for teams tired of flaky watchers and opaque stack traces. Every transform stays inspectable down to column spans.",
        mobileCta: "Inspect Benchmarks",
        highlights: [
          { icon: "target", title: "Exact Source Spans", body: "Readable diagnostics point directly to origin" },
          { icon: "lock", title: "Offline CI Ready", body: "Hermetic binary runs completely airgapped" },
          { icon: "chart", title: "Diff-Only Rebuilds", body: "Reuses unchanged AST chunks across branches" },
          { icon: "zap", title: "Drop-In Migration", body: "Adopts existing tsconfig cleanly in one pass" },
        ],
      },
    },
    // consumer-app (3)
    {
      id: "v2_hero_app_1",
      archetype: "consumer-app",
      content: {
        badge: "iOS 18 · Android · macOS Native",
        headline: "A Quiet Shelf For Daily Thinking.",
        subheadline: "Capture links, voice memos, and daily priorities in under two seconds. Syncs offline with end-to-end local encryption and zero ads.",
        mobileCta: "Send Download Link",
        highlights: [
          { icon: "zap", title: "Two-Second Capture", body: "Global hotkey and mobile share extension" },
          { icon: "lock", title: "Encrypted Offline Sync", body: "Private vault that works seamlessly on flights" },
          { icon: "book", title: "Plain Markdown Export", body: "Own every note forever with open files" },
          { icon: "calendar", title: "Calm Morning Digest", body: "Gentle daily slate with zero red counters" },
        ],
      },
    },
    {
      id: "v2_hero_app_2",
      archetype: "consumer-app",
      content: {
        badge: "Private By Default · Free Core Tier",
        headline: "Keep What Matters. Drop The Noise.",
        subheadline: "Replace forty open browser tabs and sticky notes with one tactile workspace designed for calm mornings instead of notification fatigue.",
        mobileCta: "Get App Invite",
        highlights: [
          { icon: "shield", title: "Zero Tracking SDKs", body: "No analytics profiling or behavioral ads" },
          { icon: "clock", title: "Soft Evening Wind-Down", body: "Auto-parks unfinished items cleanly" },
          { icon: "target", title: "Instant Search", body: "Finds any saved note offline in 12ms" },
          { icon: "users", title: "Selective Shared Lists", body: "Share a reading shelf without account walls" },
        ],
      },
    },
    {
      id: "v2_hero_app_3",
      archetype: "consumer-app",
      content: {
        badge: "4.2 MB Install · Syncs Everywhere",
        headline: "Organize Your Day Without Friction.",
        subheadline: "Tactile cards, quiet typography, and battery-friendly speed built for people who read, write, and finish calm daily routines.",
        mobileCta: "Try On Any Device",
        highlights: [
          { icon: "zap", title: "Instant Cold Start", body: "Opens directly to your capture sheet" },
          { icon: "book", title: "Smart Shelf Grouping", body: "Sorts articles, tasks, and quotes quietly" },
          { icon: "lock", title: "Device-Key Security", body: "Only your trusted devices hold the key" },
          { icon: "badge", title: "Free Forever Core", body: "Full offline notes with zero trial countdown" },
        ],
      },
    },
    // portfolio (3)
    {
      id: "v2_hero_port_1",
      archetype: "portfolio",
      content: {
        badge: "Independent Practice · Q3 Availability",
        headline: "Interfaces Built With Editorial Restraint.",
        subheadline: "{{partnerName}} partners with founders and technical teams to design and ship bespoke web flagships, design systems, and crisp frontend craft.",
        mobileCta: "Start A Conversation",
        highlights: [
          { icon: "target", title: "Principal-Led Execution", body: "Senior design and production TypeScript in one pair" },
          { icon: "book", title: "Typographic Authority", body: "Distinct scale, contrast, and calm pacing" },
          { icon: "zap", title: "Browser Prototypes Early", body: "Real responsive code from week one" },
          { icon: "lock", title: "Fixed-Scope Sprints", body: "Clear four to six week delivery windows" },
        ],
      },
    },
    {
      id: "v2_hero_port_2",
      archetype: "portfolio",
      content: {
        badge: "Selected Works · 2019–2025",
        headline: "Design Systems That Feel Effortless.",
        subheadline: "From early positioning to production React components—creating digital flagships that avoid template sameness cleanly.",
        mobileCta: "Request Case Dossier",
        highlights: [
          { icon: "chart", title: "Meridian Audio Launch", body: "3.1x lift in direct product inquiries" },
          { icon: "book", title: "Kestrel Developer Docs", body: "Unified dark/light token architecture" },
          { icon: "shield", title: "Accessible By Default", body: "Keyboard parity and strict contrast rules" },
          { icon: "clock", title: "Clean Repo Handoff", body: "Zero dead CSS or brittle external bloat" },
        ],
      },
    },
    {
      id: "v2_hero_port_3",
      archetype: "portfolio",
      content: {
        badge: "Design & Systems Studio · Open For Q4",
        headline: "Craft For Products Worth Noticing.",
        subheadline: "Working directly with a small number of ambitious teams each quarter to build memorable product narratives and durable UI foundations.",
        mobileCta: "Inquire On Scope",
        highlights: [
          { icon: "target", title: "Editorial Direction", body: "Visual language built around your voice" },
          { icon: "zap", title: "Sub-Second Speed", body: "Tight asset budgets and crisp layout stability" },
          { icon: "book", title: "Token Libraries", body: "Variables shared cleanly between studio and repo" },
          { icon: "users", title: "Direct Weekly Demos", body: "Zero agency middlemen or handoff drift" },
        ],
      },
    },
    // local-service (3)
    {
      id: "v2_hero_local_1",
      archetype: "local-service",
      content: {
        badge: "Licensed & Insured · Same-Day Metro Dispatch",
        headline: "Honest Home Repairs. Upfront Flat Quotes.",
        subheadline: "Trusted neighborhood technicians for plumbing, electrical, and climate systems. Written flat-rate approval before we start—backed by a 24-month warranty.",
        mobileCta: "Call Local Dispatch",
        highlights: [
          { icon: "clock", title: "$79 Diagnostic Call-Out", body: "Credited 100% toward any approved repair" },
          { icon: "shield", title: "24-Month Warranty", body: "Parts and workmanship protected in writing" },
          { icon: "users", title: "Stocked Local Vans", body: "Most repairs finished in a single visit" },
          { icon: "badge", title: "Live Arrival Alerts", body: "SMS update 20 mins before we knock" },
        ],
      },
    },
    {
      id: "v2_hero_local_2",
      archetype: "local-service",
      content: {
        badge: "Northside · Riverview · Oakridge Coverage",
        headline: "Punctual Pros Who Respect Your Home.",
        subheadline: "Skip vague arrival windows and surprise hourly bills. {{brand}} pairs clean diagnostic inspections with transparent fixed-price options on every call.",
        mobileCta: "Book Same-Day Slot",
        highlights: [
          { icon: "badge", title: "Licensed Master Crew", body: "Background-checked local specialists" },
          { icon: "lock", title: "Zero Surprise Add-Ons", body: "Exact flat-rate price locked upfront" },
          { icon: "shield", title: "Spotless Cleanup", body: "Boot covers and drop cloths on every visit" },
          { icon: "clock", title: "Evening & Sat Slots", body: "Standard rates with no weekend traps" },
        ],
      },
    },
    {
      id: "v2_hero_local_3",
      archetype: "local-service",
      content: {
        badge: "2-Hour Arrival Windows · Direct Phone Line",
        headline: "Fixed Right On The First Neighborhood Visit.",
        subheadline: "Urgent leak, breaker fault, or seasonal tune-up—talk directly to our local dispatcher and get a stocked van rolled the same afternoon.",
        mobileCta: "Speak To Dispatch",
        highlights: [
          { icon: "zap", title: "Same-Day Emergency", body: "Dedicated slots held daily for urgent calls" },
          { icon: "target", title: "Root-Cause Inspection", body: "Clear options between repair or replacement" },
          { icon: "shield", title: "Full Liability Coverage", body: "Residential & light commercial certified" },
          { icon: "message", title: "Human Phone Support", body: "Direct metro desk with zero phone trees" },
        ],
      },
    },
    // editorial-luxury (3)
    {
      id: "v2_hero_lux_1",
      archetype: "editorial-luxury",
      content: {
        badge: "Edition IV · Small-Batch Numbered Atelier",
        headline: "Objects Shaped For Quiet Permanence.",
        subheadline: "Cut from oak-bark tanned hides, unbleached Belgian linen, and cast brass. Numbered by hand and meant to deepen warmly across decades of carry.",
        mobileCta: "Request Private Lookbook",
        highlights: [
          { icon: "badge", title: "120 Pieces Per Lot", body: "Small seasonal batches with origin stamps" },
          { icon: "shield", title: "Lifetime Studio Repair", body: "Complimentary restitching & edge care" },
          { icon: "book", title: "Botanical Full Grain", body: "Chrome-free hides selected from family mills" },
          { icon: "lock", title: "Unlacquered Brass", body: "Solid hardware that ages gracefully" },
        ],
      },
    },
    {
      id: "v2_hero_lux_2",
      archetype: "editorial-luxury",
      content: {
        badge: "Autumn / Winter · Provenance Catalogue",
        headline: "Material Honesty Above Ornament.",
        subheadline: "{{brand}} crafts understated daily objects without synthetic linings, painted grain, or seasonal markdowns—sold directly from our studio bench.",
        mobileCta: "Explore Edition IV",
        highlights: [
          { icon: "target", title: "Single-Panel Cuts", body: "Clean architecture from full center hides" },
          { icon: "book", title: "Waxed Linen Stitch", body: "Two-needle saddle seams that hold for life" },
          { icon: "clock", title: "Natural Patina", body: "Unsealed surfaces deepen with warm handling" },
          { icon: "gift", title: "Archival Packaging", body: "Numbered card and raw cotton pouch enclosed" },
        ],
      },
    },
    {
      id: "v2_hero_lux_3",
      archetype: "editorial-luxury",
      content: {
        badge: "Direct Atelier · Complimentary Worldwide Courier",
        headline: "Fewer Pieces. Built To Outlast Decades.",
        subheadline: "Every seam, bevel, and brass rivet is inspected on our bench before signature numbering and dispatch.",
        mobileCta: "Arrange Private Viewing",
        highlights: [
          { icon: "badge", title: "Signed Provenance Card", body: "Mill lot, hide grade, and maker initials" },
          { icon: "shield", title: "No Synthetic Fillers", body: "Natural fiber reinforcements throughout" },
          { icon: "zap", title: "Bespoke Debossing", body: "Subtle three-initial blind stamp included" },
          { icon: "message", title: "Studio Concierge", body: "Direct consultation prior to ordering" },
        ],
      },
    },
  ],
  features: [
    // dev-tool (3)
    {
      id: "v2_feat_devtool_1",
      archetype: "dev-tool",
      content: {
        eyebrow: "CORE ENGINE",
        title: "Built For Speed And Predictable CI",
        subtitle: "Four engineering guarantees verified across every commit and deployment target.",
        items: [
          { icon: "zap", title: "Content-Hashed Graph", visual: "area", body: "Only re-runs tasks whose exact AST inputs changed locally or remotely." },
          { icon: "lock", title: "Strict Type Boundaries", visual: "risk", body: "Validates payloads at runtime while inferring client hooks with zero codegen lag." },
          { icon: "chart", title: "Zero-Allocation Lexer", visual: "candles", body: "Scans large TypeScript workspaces cleanly inside strict memory ceilings." },
          { icon: "shield", title: "Reproducible Tarballs", visual: "discipline", body: "Byte-identical production artifacts across developer laptops and CI runners." },
        ],
      },
    },
    {
      id: "v2_feat_devtool_2",
      archetype: "dev-tool",
      content: {
        eyebrow: "DEVELOPER WORKFLOW",
        title: "Every Flagship Primitive In One Binary",
        subtitle: "Skip brittle plugin graphs and ship readable modules with deterministic diagnostics.",
        items: [
          { icon: "book", title: "Zero-Config Monorepos", visual: "area", body: "Resolves internal package imports directly without custom path rewrites." },
          { icon: "target", title: "Actionable Error Spans", visual: "risk", body: "Points straight to source lines and offending schema keys instead of wrappers." },
          { icon: "zap", title: "Sub-5ms Watch Loop", visual: "candles", body: "Filesystem events trigger minimal scoped invalidation automatically." },
          { icon: "lock", title: "Edge & Node Targets", visual: "discipline", body: "Emits tree-shaken ESM bundles ready for workers, containers, or static hosts." },
        ],
      },
    },
    {
      id: "v2_feat_devtool_3",
      archetype: "dev-tool",
      content: {
        eyebrow: "BENCHMARK PROFILE",
        title: "Measurable Latency At Every Stage",
        subtitle: "Predictable build phases without background memory leaks or daemon crashes.",
        items: [
          { icon: "chart", title: "Parallel AST Passes", visual: "area", body: "Utilizes available cores evenly across cold builds without thrashing disks." },
          { icon: "shield", title: "Immutable Artifact Store", visual: "risk", body: "Pulls verified build cache safely over HTTPS in seconds." },
          { icon: "book", title: "Inline Trace Viewer", visual: "candles", body: "Exports clean Chrome DevTools JSON profiles on `--trace`." },
          { icon: "users", title: "Gradual Adoption", visual: "discipline", body: "Integrates alongside existing scripts one package at a time." },
        ],
      },
    },
    // consumer-app (3)
    {
      id: "v2_feat_app_1",
      archetype: "consumer-app",
      content: {
        eyebrow: "DAILY WORKFLOW",
        title: "Designed To Stay Out Of Your Way",
        subtitle: "Quiet ergonomics tailored for people who think better without bloated dashboards.",
        items: [
          { icon: "zap", title: "Two-Second Global Capture", visual: "area", body: "Drop text, clipped links, or quick voice notes before switching tasks." },
          { icon: "lock", title: "End-To-End Local Vault", visual: "risk", body: "Works seamlessly offline with device-side encryption before any sync." },
          { icon: "calendar", title: "Morning Focus Slate", visual: "candles", body: "Pick three calm priorities every morning and hide the rest gently." },
          { icon: "book", title: "Open File Portability", visual: "discipline", body: "Batch-export plain Markdown folders and JSON snapshots in one click." },
        ],
      },
    },
    {
      id: "v2_feat_app_2",
      archetype: "consumer-app",
      content: {
        eyebrow: "CALM ARCHITECTURE",
        title: "Fast On Mobile, Uncluttered On Desktop",
        subtitle: "Every interaction tuned for battery life, crisp legibility, and distraction-free habits.",
        items: [
          { icon: "clock", title: "Zero Streak Guilt", visual: "area", body: "Reschedule missed items with one swipe instead of punishing red badges." },
          { icon: "target", title: "12ms Offline Search", visual: "risk", body: "Instant fuzzy search over thousands of personal notes locally." },
          { icon: "shield", title: "Ad-Free By Principle", visual: "candles", body: "Sustained transparently by optional Pro storage, never attention mining." },
          { icon: "users", title: "Clean Shared Shelves", visual: "discipline", body: "Publish a read-only reading list or trip plan via private link." },
        ],
      },
    },
    {
      id: "v2_feat_app_3",
      archetype: "consumer-app",
      content: {
        eyebrow: "QUIET CRAFT",
        title: "Respects Your Attention & Device",
        subtitle: "Native lightness paired with thoughtful daily rituals.",
        items: [
          { icon: "zap", title: "Zero Spinner Launches", visual: "area", body: "Opens straight into ready state with zero splash delays." },
          { icon: "book", title: "Adaptive Typography", visual: "risk", body: "Long-form reading views tuned for daytime paper and nocturnal ink." },
          { icon: "calendar", title: "Weekend Recap Card", visual: "candles", body: "Gentle Friday summary showing completed notes without vanity noise." },
          { icon: "lock", title: "Biometric Lock", visual: "discipline", body: "Protect sensitive journals behind Touch ID or Face ID natively." },
        ],
      },
    },
    // portfolio (3)
    {
      id: "v2_feat_port_1",
      archetype: "portfolio",
      content: {
        eyebrow: "CAPABILITIES",
        title: "Design Direction & Production Code",
        subtitle: "Eliminating translation loss between visual concept and shipped web experience.",
        items: [
          { icon: "target", title: "Brand & Editorial Web", visual: "area", body: "Flagship launch sites shaped around distinctive voice and pacing." },
          { icon: "book", title: "Design Token Architecture", visual: "risk", body: "Scalable light, dark, and inverted contrast rules shared cleanly." },
          { icon: "zap", title: "Interactive Prototypes", visual: "candles", body: "Real browser motion and micro-craft tested on phones and laptops." },
          { icon: "shield", title: "Performance & A11y", visual: "discipline", body: "Zero layout shift, fast loads, and complete keyboard support." },
        ],
      },
    },
    {
      id: "v2_feat_port_2",
      archetype: "portfolio",
      content: {
        eyebrow: "SELECTED ENGAGEMENTS",
        title: "Work Measured By Clarity And Longevity",
        subtitle: "Representative engagements shipped directly in TypeScript and CSS.",
        items: [
          { icon: "chart", title: "Meridian Audio Systems", visual: "area", body: "Interactive flagship combining tactile hardware previews with quiet specs." },
          { icon: "book", title: "Kestrel Cloud Engine", visual: "risk", body: "High-density technical docs redesigned around clear reading measure." },
          { icon: "badge", title: "Sable Editions Atelier", visual: "candles", body: "Nocturnal commerce experience honoring photography and natural grain." },
          { icon: "users", title: "Northstar Product Team", visual: "discipline", body: "Consolidated forty fragmented UI patterns into twelve strict primitives." },
        ],
      },
    },
    {
      id: "v2_feat_port_3",
      archetype: "portfolio",
      content: {
        eyebrow: "PRINCIPLES",
        title: "Why Teams Hire An Independent Principal",
        subtitle: "High ownership, direct communication, and zero bloated handoff decks.",
        items: [
          { icon: "clock", title: "Rapid Staging Reviews", visual: "area", body: "Clickable staging links shared weekly inside your own workflow." },
          { icon: "target", title: "Restraint Over Ornament", visual: "risk", body: "One focal interaction per page while supporting information breathes." },
          { icon: "zap", title: "Production React Delivery", visual: "candles", body: "Strict TypeScript PRs ready for your core repository." },
          { icon: "lock", title: "Clean Team Handoff", visual: "discipline", body: "Full documentation so internal engineers extend effortlessly." },
        ],
      },
    },
    // local-service (3)
    {
      id: "v2_feat_local_1",
      archetype: "local-service",
      content: {
        eyebrow: "CORE SERVICES",
        title: "Complete Care For Residential & Light Commercial",
        subtitle: "Handled cleanly by licensed metro specialists arriving with stocked service trucks.",
        items: [
          { icon: "zap", title: "Same-Day Emergency Fix", visual: "area", body: "Urgent leaks, shorts, and system shutdowns prioritized cleanly." },
          { icon: "shield", title: "Annual Safety Tune-Ups", visual: "risk", body: "Detailed 24-point inspection catching worn seals before failures." },
          { icon: "target", title: "Full System Upgrades", visual: "candles", body: "High-efficiency replacements sized accurately to your floorplan." },
          { icon: "badge", title: "Upfront Flat Quotes", visual: "discipline", body: "Review written repair options cleanly before any tool comes out." },
        ],
      },
    },
    {
      id: "v2_feat_local_2",
      archetype: "local-service",
      content: {
        eyebrow: "COVERAGE ZONES",
        title: "Local Neighborhood Crew You Recognize",
        subtitle: "Dedicated service routes keeping travel light and arrival windows dependable.",
        items: [
          { icon: "clock", title: "2-Hour Arrival Windows", visual: "area", body: "Real SMS tracking 20 minutes before your technician pulls up." },
          { icon: "users", title: "One-Visit Van Stock", visual: "risk", body: "Commercial-grade valves, breakers, and seals carried daily." },
          { icon: "lock", title: "Protected Workspaces", visual: "candles", body: "Shoe covers, floor runners, and spotless cleanup every single job." },
          { icon: "shield", title: "24-Month Guarantee", visual: "discipline", body: "Parts and workmanship covered transparently on every receipt." },
        ],
      },
    },
    {
      id: "v2_feat_local_3",
      archetype: "local-service",
      content: {
        eyebrow: "TRANSPARENT BILLING",
        title: "No Hourly Clock Watching Or Hidden Add-Ons",
        subtitle: "Straightforward flat pricing designed to remove guesswork from home upkeep.",
        items: [
          { icon: "badge", title: "Credited Diagnostic Fee", visual: "area", body: "$79 on-site inspection applies cleanly toward approved work." },
          { icon: "book", title: "Clear Option Sheets", visual: "risk", body: "Compare essential fixes against long-term upgrades side by side." },
          { icon: "message", title: "Direct Local Desk", visual: "candles", body: "Speak to real dispatchers based right here in town." },
          { icon: "shield", title: "Permit & Code Ready", visual: "discipline", body: "Installations completed cleanly to current municipal safety codes." },
        ],
      },
    },
    // editorial-luxury (3)
    {
      id: "v2_feat_lux_1",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "MATERIAL PROVENANCE",
        title: "Honest Fibers Chosen To Age With Grace",
        subtitle: "Four tactile hallmarks defining every piece in Edition IV.",
        items: [
          { icon: "badge", title: "Oak-Bark Tanned Hide", visual: "area", body: "Drum-tanned over fourteen months in small botanical pits without chrome." },
          { icon: "book", title: "Unbleached Belgian Linen", visual: "risk", body: "Dense basket-weave canvas resistant to stretch and tearing." },
          { icon: "shield", title: "Sand-Cast Solid Brass", visual: "candles", body: "Unlacquered hardware milled in Sheffield that deepens warmly." },
          { icon: "lock", title: "Hand-Waxed Saddle Seam", visual: "discipline", body: "Two-needle linen stitching engineered never to unravel." },
        ],
      },
    },
    {
      id: "v2_feat_lux_2",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "ATELIER DISCIPLINE",
        title: "Crafted Slowly Without Seasonal Compromise",
        subtitle: "Small numbered releases produced under one studio roof with full traceability.",
        items: [
          { icon: "target", title: "Architectural Gussets", visual: "area", body: "Structured geometry standing upright without synthetic board fillers." },
          { icon: "clock", title: "14-Step Edge Burnish", visual: "risk", body: "Bevelled, dyed, and beeswaxed until seams feel seamless to the hand." },
          { icon: "gift", title: "Numbered Edition Stamp", visual: "candles", body: "Blind-debossed batch number and provenance card enclosed." },
          { icon: "shield", title: "Lifetime Studio Care", visual: "discipline", body: "Complimentary restitching and conditioning balm service forever." },
        ],
      },
    },
    {
      id: "v2_feat_lux_3",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "STEWARDSHIP",
        title: "Made For Ownership Measured In Decades",
        subtitle: "Zero coated splits, zero seasonal clearance cycles, zero disposability.",
        items: [
          { icon: "book", title: "Traceable Tannery Lots", visual: "area", body: "Every batch records farm origin, mill date, and finisher initials." },
          { icon: "badge", title: "Bespoke Debossing", visual: "risk", body: "Optional quiet three-letter monogram stamped on inside flap." },
          { icon: "users", title: "Direct Collector Line", visual: "candles", body: "Speak with studio craftspeople directly before commissioning." },
          { icon: "lock", title: "Insured Global Courier", visual: "discipline", body: "Dispatched in unbleached cotton pouches with full tracking." },
        ],
      },
    },
  ],
  steps: [
    {
      id: "v2_steps_devtool_1",
      archetype: "dev-tool",
      content: {
        eyebrow: "QUICKSTART",
        title: "From Cold Repo To Cached Builds In Minutes",
        subtitle: "Three crisp commands with zero breaking config rewrites.",
        items: [
          { title: "Add Single Binary", body: "Install the local package cleanly without heavy transitive dependencies." },
          { title: "Generate Typed Manifest", body: "Auto-detect workspace boundaries and strict check targets." },
          { title: "Verify & Ship Reproducibly", body: "Run incremental local watches and hermetic CI releases." },
        ],
      },
    },
    {
      id: "v2_steps_devtool_2",
      archetype: "dev-tool",
      content: {
        eyebrow: "ADOPTION PATH",
        title: "Drop Into Any Existing Stack",
        subtitle: "Incremental integration built for live production teams.",
        items: [
          { title: "Profile Current Pipeline", body: "Benchmark slow stages in one read-only scan." },
          { title: "Enable Artifact Hashing", body: "Skip unchanged package builds cleanly across commits." },
          { title: "Enforce Boundary Contracts", body: "Lock zero-warning types in CI automatically." },
        ],
      },
    },
    {
      id: "v2_steps_app_1",
      archetype: "consumer-app",
      content: {
        eyebrow: "HOW IT FLOWS",
        title: "Three Calm Moments In Every Day",
        subtitle: "Capture quickly, stay focused, and wind down clean.",
        items: [
          { title: "Capture In Two Taps", body: "Save notes, voice memos, or web articles instantaneously offline." },
          { title: "Focus On Today's Three", body: "Keep only meaningful items visible during deep work hours." },
          { title: "Close With Calm Recap", body: "Snooze or archive finished cards effortlessly before evening." },
        ],
      },
    },
    {
      id: "v2_steps_app_2",
      archetype: "consumer-app",
      content: {
        eyebrow: "GETTING STARTED",
        title: "Ready Across All Devices In 60 Seconds",
        subtitle: "Private local setup with optional encrypted sync.",
        items: [
          { title: "Install On Phone & Desktop", body: "Native builds stay light under 5 MB across platforms." },
          { title: "Import Plain Notes", body: "Bring existing Markdown files cleanly with folder structure intact." },
          { title: "Pair Your Devices", body: "Scan encrypted QR key—zero passwords sitting on servers." },
        ],
      },
    },
    {
      id: "v2_steps_port_1",
      archetype: "portfolio",
      content: {
        eyebrow: "ENGAGEMENT FLOW",
        title: "How Each Commission Moves To Launch",
        subtitle: "Linear weekly progress straight inside real browser staging.",
        items: [
          { title: "Discovery & Narrative Audit", body: "Define audience, visual tone, and clear conversion goals." },
          { title: "Live Art Direction & System", body: "Review interactive typography and dark/light contrast in browser." },
          { title: "Production Build & Handoff", body: "Ship tested React code cleanly into your team's repository." },
        ],
      },
    },
    {
      id: "v2_steps_port_2",
      archetype: "portfolio",
      content: {
        eyebrow: "WORKING CADENCE",
        title: "Direct Collaboration, Week By Week",
        subtitle: "Zero bloated slide decks or layer-cake account managers.",
        items: [
          { title: "Align On Scope & References", body: "Lock deliverables and fixed timeline prior to kickoff." },
          { title: "Iterate Weekly Staging Builds", body: "Inspect live URLs on desktop and 390px mobile early." },
          { title: "Publish & Document Tokens", body: "Deliver clean design tokens and editorial rules for your team." },
        ],
      },
    },
    {
      id: "v2_steps_local_1",
      archetype: "local-service",
      content: {
        eyebrow: "HOW SERVICE WORKS",
        title: "Three Clear Steps From Call To Fix",
        subtitle: "No phone trees, no arrival guesswork, no hourly billing surprises.",
        items: [
          { title: "Book Your Two-Hour Window", body: "Speak to local dispatch and receive live SMS arrival updates." },
          { title: "Review Written Flat Options", body: "Your technician inspects first and locks exact pricing upfront." },
          { title: "Completed Clean With Warranty", body: "Tested thoroughly and covered for 24 months in writing." },
        ],
      },
    },
    {
      id: "v2_steps_local_2",
      archetype: "local-service",
      content: {
        eyebrow: "DISPATCH PROTOCOL",
        title: "Predictable Neighborhood Care",
        subtitle: "Every appointment follows one verified checklist.",
        items: [
          { title: "En-Route Text Alert", body: "Know your pro's name and exact ETA before opening the door." },
          { title: "Thorough Safety Diagnostic", body: "Identify root causes clearly instead of patching symptoms." },
          { title: "Single-Visit Resolution", body: "Stocked commercial vans finish most repairs on the spot." },
        ],
      },
    },
    {
      id: "v2_steps_lux_1",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "ATELIER SEQUENCE",
        title: "From Mill Lot To Numbered Dispatch",
        subtitle: "Every piece moves unhurriedly through four studio hands.",
        items: [
          { title: "Select Botanical Lot", body: "Only unblemished center cuts enter cutting after seasoning." },
          { title: "Hand Skive & Saddle Stitch", body: "Two-needle waxed linen seams tensioned for decades of carry." },
          { title: "Number, Balm & Wrap", body: "Blind-debossed edition stamp with cotton dust pouch enclosed." },
        ],
      },
    },
    {
      id: "v2_steps_lux_2",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "COMMISSIONING",
        title: "Private Viewing & Small-Batch Ordering",
        subtitle: "Transparent batch allocations with lifetime studio maintenance.",
        items: [
          { title: "Inspect Current Lot Specs", body: "Review exact leather weights, hardware finishes, and dimensions." },
          { title: "Select Optional Monogram", body: "Subtle three-character blind stamp applied prior to finishing." },
          { title: "Enjoy Lifetime Workshop Care", body: "Return pieces anytime for complimentary restitch or balm." },
        ],
      },
    },
  ],
  mentor: [
    {
      id: "v2_mentor_devtool_1",
      archetype: "dev-tool",
      content: { role: "Engineering Architecture", badge: "Open Core", title: "Built By Engineers Tired Of Slow Builds", body: "{{brand}} eliminates hidden plugin side effects with a single statically typed graph engine written for clarity and speed.", ctaLabel: "Read Architecture Notes" },
    },
    {
      id: "v2_mentor_devtool_2",
      archetype: "dev-tool",
      content: { role: "Maintainer Notes", badge: "MIT License", title: "Transparent Core With Long-Term Stability", body: "Designed around stable config schemas, zero breaking flag churn, and predictable runtime behavior across platforms.", ctaLabel: "Explore Release Log" },
    },
    {
      id: "v2_mentor_app_1",
      archetype: "consumer-app",
      content: { role: "Product Philosophy", badge: "Local-First", title: "Calm Software Built To Last", body: "{{brand}} respects your focus with crisp typography, instant offline speed, and zero manipulative streaks or ad trackers.", ctaLabel: "Download Free Core" },
    },
    {
      id: "v2_mentor_app_2",
      archetype: "consumer-app",
      content: { role: "Privacy Commitment", badge: "Encrypted", title: "Your Notes Stay Yours Always", body: "Keys remain solely on your paired devices while full Markdown exports ensure permanent freedom from lock-in.", ctaLabel: "Get App Link" },
    },
    {
      id: "v2_mentor_port_1",
      archetype: "portfolio",
      content: { role: "Principal Designer & Engineer", badge: "Direct Practice", title: "{{partnerName}} — Independent Direction", body: "Twelve years designing and engineering web flagships, design systems, and tactile browser experiences directly with founding teams.", ctaLabel: "Schedule Intro Call" },
    },
    {
      id: "v2_mentor_port_2",
      archetype: "portfolio",
      content: { role: "Studio Practice", badge: "Small Roster", title: "Crafted Direct With {{partnerName}}", body: "Every project stays hands-on from typographic exploration through final accessible TypeScript commits.", ctaLabel: "Inquire On Q3" },
    },
    {
      id: "v2_mentor_local_1",
      archetype: "local-service",
      content: { role: "Master Technician Crew", badge: "Licensed & Bonded", title: "Neighborhood Craft Backed In Writing", body: "{{brand}} is family-operated right here in town—hiring career tradespeople paid fairly for clean work, never pushy sales commissions.", ctaLabel: "Call Local Dispatch" },
    },
    {
      id: "v2_mentor_local_2",
      archetype: "local-service",
      content: { role: "Service Guarantee", badge: "24-Mo Warranty", title: "Straight Answers From Real Local Pros", body: "We diagnose honestly, present exact flat-rate choices upfront, and leave utility rooms cleaner than we found them.", ctaLabel: "Request Flat Estimate" },
    },
    {
      id: "v2_mentor_lux_1",
      archetype: "editorial-luxury",
      content: { role: "Atelier Stewardship", badge: "Edition IV", title: "Inside The {{brand}} Studio Bench", body: "Working directly with heritage tanneries and Sheffield brass foundries to craft quiet, serviceable pieces free of seasonal waste.", ctaLabel: "Request Catalogue" },
    },
    {
      id: "v2_mentor_lux_2",
      archetype: "editorial-luxury",
      content: { role: "Maker Notes", badge: "Hand-Numbered", title: "Provenance Guided By {{partnerName}}", body: "Each batch is cut, saddle-stitched, and inspected under one roof—built to earn honest character year after year.", ctaLabel: "Arrange Viewing" },
    },
  ],
  stats: [
    { id: "v2_stats_devtool_1", archetype: "dev-tool", content: { items: [{ text: "1.4ms", label: "Warm incremental rebuild" }, { text: "0 Deps", label: "External runtime packages" }, { text: "18 KB", label: "Typed client SDK footprint" }, { text: "MIT", label: "Permissive open core" }] } },
    { id: "v2_stats_devtool_2", archetype: "dev-tool", content: { items: [{ text: "SHA-256", label: "Verified cache manifests" }, { text: "100%", label: "Strict TypeScript ESM" }, { text: "11s", label: "Typical full CI pipeline" }, { text: "Node 20+", label: "Edge & worker portable" }] } },
    { id: "v2_stats_app_1", archetype: "consumer-app", content: { items: [{ text: "< 200ms", label: "Cold offline app launch" }, { text: "4.2 MB", label: "Lightweight native binary" }, { text: "E2EE", label: "Device-key local encryption" }, { text: "0 Ads", label: "Trackers or feed distractions" }] } },
    { id: "v2_stats_app_2", archetype: "consumer-app", content: { items: [{ text: "Offline", label: "Full capture on flights" }, { text: "2 Taps", label: "Fast voice & text entry" }, { text: "Markdown", label: "Open archival export" }, { text: "Free", label: "Core shelf without expiry" }] } },
    { id: "v2_stats_port_1", archetype: "portfolio", content: { items: [{ text: "4–6 Wks", label: "Focused flagship launch" }, { text: "Principal", label: "Senior execution start to ship" }, { text: "100%", label: "Production React & TS" }, { text: "2 Slots", label: "Max concurrent clients" }] } },
    { id: "v2_stats_port_2", archetype: "portfolio", content: { items: [{ text: "Q3–Q4", label: "Current booking window" }, { text: "AA+", label: "Contrast & a11y audited" }, { text: "Weekly", label: "Live browser staging reviews" }, { text: "Fixed", label: "Transparent sprint scope" }] } },
    { id: "v2_stats_local_1", archetype: "local-service", content: { items: [{ text: "$79", label: "Diagnostic credited to work" }, { text: "2-Hr", label: "Confirmed arrival window" }, { text: "24 Mo", label: "Written labor & parts cover" }, { text: "Same-Day", label: "Stocked metro dispatch" }] } },
    { id: "v2_stats_local_2", archetype: "local-service", content: { items: [{ text: "Flat Rate", label: "Written quote before repair" }, { text: "Licensed", label: "Master insured technicians" }, { text: "SMS ETA", label: "20-min pre-arrival alert" }, { text: "7 Days", label: "Emergency neighborhood desk" }] } },
    { id: "v2_stats_lux_1", archetype: "editorial-luxury", content: { items: [{ text: "120", label: "Numbered pieces per batch" }, { text: "14 Mo", label: "Oak-bark botanical tanning" }, { text: "Lifetime", label: "Complimentary stitch care" }, { text: "Brass", label: "Unlacquered cast fittings" }] } },
    { id: "v2_stats_lux_2", archetype: "editorial-luxury", content: { items: [{ text: "Edition IV", label: "Current seasonal release" }, { text: "Single Cut", label: "Full-grain center hides" }, { text: "Waxed", label: "Hand-tensioned linen thread" }, { text: "Direct", label: "Studio to collector courier" }] } },
  ],
  testimonials: [
    { id: "v2_test_devtool_1", archetype: "dev-tool", content: { eyebrow: "ENGINEERING TEAMS", title: "What Builders Notice After Switching", subtitle: "Notes from platform leads running {{brand}} in production CI." } },
    { id: "v2_test_devtool_2", archetype: "dev-tool", content: { eyebrow: "ADOPTION STORIES", title: "Faster Feedback Across Monorepos", subtitle: "Real experiences cutting build friction without config churn." } },
    { id: "v2_test_app_1", archetype: "consumer-app", content: { eyebrow: "DAILY NOTES", title: "Calm Morning Feedback", subtitle: "How people use {{brand}} to keep deep focus without notification noise." } },
    { id: "v2_test_app_2", archetype: "consumer-app", content: { eyebrow: "READER VOICES", title: "Built For Quiet Consistency", subtitle: "Unedited comments from long-term offline-first users." } },
    { id: "v2_test_port_1", archetype: "portfolio", content: { eyebrow: "CLIENT NOTES", title: "Founders & Product Leads", subtitle: "Reflections from teams who shipped flagship work with {{partnerName}}." } },
    { id: "v2_test_port_2", archetype: "portfolio", content: { eyebrow: "PARTNER FEEDBACK", title: "Direct Senior Craft", subtitle: "What teams say after six weeks from framing to merged PR." } },
    { id: "v2_test_local_1", archetype: "local-service", content: { eyebrow: "NEIGHBORHOOD REVIEWS", title: "Homeowners Across The Metro", subtitle: "Verified local feedback from recent same-day service visits." } },
    { id: "v2_test_local_2", archetype: "local-service", content: { eyebrow: "LOCAL TRUST", title: "Why Neighbors Call Us Back", subtitle: "Unedited reviews highlighting punctual arrivals and upfront quotes." } },
    { id: "v2_test_lux_1", archetype: "editorial-luxury", content: { eyebrow: "COLLECTOR NOTES", title: "Living With Natural Grain", subtitle: "Letters from long-time owners on patina, hardware, and stitch care." } },
    { id: "v2_test_lux_2", archetype: "editorial-luxury", content: { eyebrow: "ATELIER ARCHIVE", title: "Notes On Edition Ownership", subtitle: "Reflections from collectors carrying earlier numbered lots." } },
  ],
  offer: [
    {
      id: "v2_offer_devtool_1",
      archetype: "dev-tool",
      content: {
        eyebrow: "OPEN CORE & TEAM",
        title: "Start Local Free. Scale With Remote CI.",
        subtitle: "Zero per-seat runtime tax for local workflows; optional remote cache for distributed teams.",
        priceLabel: "MIT Open Core",
        priceNote: "npx {{brand}} init · Zero trial walls",
        items: ["Full CLI, watch daemon & strict bundler locally", "TypeScript SDK + JSON diagnostic reporter", "GitHub Actions & S3 remote artifact adapters", "Long-term LTS migration guarantees"],
        ctaLabel: "Request Access & Docs",
      },
    },
    {
      id: "v2_offer_devtool_2",
      archetype: "dev-tool",
      content: {
        eyebrow: "RELEASE PACKAGE v2.8",
        title: "Everything Shipped In One Binary",
        subtitle: "Replace fragmented build tooling with deterministic speed.",
        priceLabel: "$0 Core CLI",
        priceNote: "Optional Team Cache from $29/mo flat",
        items: ["Incremental AST compiler + source-map generator", "Cross-platform binaries for macOS, Linux & Windows", "Trace flamegraph export and bundle analyzer", "Direct engineering Discord & issue triage"],
        ctaLabel: "Copy Install Command",
      },
    },
    {
      id: "v2_offer_app_1",
      archetype: "consumer-app",
      content: {
        eyebrow: "TRANSPARENT TIERS",
        title: "Free Forever Core. Simple Sync Upgrade.",
        subtitle: "Capture and export everything cleanly on the core plan with zero time limits.",
        priceLabel: "Free Core",
        priceNote: "Optional Pro Multi-Device Sync · $4/mo",
        items: ["Unlimited local notes, tags & offline capture", "Plain Markdown & JSON one-click exports", "Zero ads, tracking SDKs, or dark patterns", "Encrypted cloud backup across unlimited devices (Pro)"],
        ctaLabel: "Send Download Link",
      },
    },
    {
      id: "v2_offer_app_2",
      archetype: "consumer-app",
      content: {
        eyebrow: "ALL PLATFORMS",
        title: "One Quiet Account Across Every Screen",
        subtitle: "Download native apps for iOS, Android, macOS, and Web today.",
        priceLabel: "$0 Start",
        priceNote: "No credit card required to start capturing",
        items: ["iOS & Android quick-capture widgets included", "Desktop offline mode with instant 12ms search", "Biometric vault lock on mobile & laptop", "Export your entire archive anytime"],
        ctaLabel: "Get App Invite",
      },
    },
    {
      id: "v2_offer_port_1",
      archetype: "portfolio",
      content: {
        eyebrow: "ENGAGEMENT SCOPE",
        title: "Fixed-Scope Sprint Or Advisory Retainer",
        subtitle: "Clear deliverables, predictable schedule, and zero open-ended agency billing.",
        priceLabel: "4–6 Wk Sprint",
        priceNote: "Two Q3–Q4 slots open · Fixed fee upfront",
        items: ["Messaging framing, art direction & typography system", "Responsive flagship pages built directly in TypeScript", "Contrast & accessibility audit at 1440px and 390px", "Full design token repo & editorial guide handoff"],
        ctaLabel: "Inquire On Scope",
      },
    },
    {
      id: "v2_offer_port_2",
      archetype: "portfolio",
      content: {
        eyebrow: "STUDIO COLLABORATION",
        title: "Senior Craft Straight Into Production",
        subtitle: "Designed for technical founders ready to elevate product perception cleanly.",
        priceLabel: "Direct Scope",
        priceNote: "Weekly staging demos · Clean PR handoff",
        items: ["Custom interactive showcase component tailored to brief", "Light, dark & inverted contrast system", "Zero external animation bloat — crisp fast loads", "Post-launch engineering pair polish"],
        ctaLabel: "Book Intro Call",
      },
    },
    {
      id: "v2_offer_local_1",
      archetype: "local-service",
      content: {
        eyebrow: "SERVICE ESTIMATE",
        title: "Upfront Flat Pricing. Zero Surprises.",
        subtitle: "Our diagnostic call-out is applied directly toward any approved repair on the same visit.",
        priceLabel: "$79 Diagnostic",
        priceNote: "Credited 100% toward completed repair",
        items: ["Thorough on-site inspection by licensed technician", "Written flat-rate quote approved before work begins", "Stocked service vans equipped for one-visit completion", "24-month written parts and labor guarantee"],
        ctaLabel: "Call Dispatch Now",
      },
    },
    {
      id: "v2_offer_local_2",
      archetype: "local-service",
      content: {
        eyebrow: "SEASONAL TUNE-UP & REPAIR",
        title: "Same-Day Neighborhood Protection",
        subtitle: "Predictable maintenance and urgent repairs backed cleanly in writing.",
        priceLabel: "Written Quote",
        priceNote: "No weekend dispatch surcharges · Insured crew",
        items: ["Confirmed 2-hour arrival window + SMS alert", "Commercial-grade OEM replacement components", "Floor runners, boot covers & full cleanup", "Paperless digital warranty & receipt"],
        ctaLabel: "Request Local Visit",
      },
    },
    {
      id: "v2_offer_lux_1",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "EDITION IV ALLOCATION",
        title: "Small-Batch Pieces. Lifetime Care.",
        subtitle: "Every object ships with numbered provenance card, beeswax balm, and studio repair cover.",
        priceLabel: "Edition IV",
        priceNote: "120 numbered pieces · Worldwide courier",
        items: ["Vegetable-tanned full-grain botanical hide", "Unbleached Belgian linen & unlacquered cast brass", "Optional quiet 3-letter blind monogramming", "Complimentary lifetime restitch & edge burnishing"],
        ctaLabel: "Request Private Lookbook",
      },
    },
    {
      id: "v2_offer_lux_2",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "DIRECT ATELIER",
        title: "Built Without Retail Markup",
        subtitle: "Purchased straight from our bench to fund honest raw fibers and slow construction.",
        priceLabel: "Numbered Lot",
        priceNote: "Ships within 5 days · 30-day uncarried return",
        items: ["Signed maker card recording mill batch origin", "Heavy unbleached cotton archival storage pouch", "Botanical conditioning balm tin enclosed", "Direct studio concierge for custom dimensions"],
        ctaLabel: "Arrange Viewing",
      },
    },
  ],
  faq: [
    {
      id: "v2_faq_devtool_1",
      archetype: "dev-tool",
      content: {
        eyebrow: "TECHNICAL FAQ",
        title: "Common Architecture Questions",
        subtitle: "Clear answers on licensing, caching, and monorepo migration.",
        items: [
          { q: "Does adopting the CLI require rewriting our tsconfig or bundler?", a: "No. Keep your existing package structure and let the tool read workspaces incrementally from day one." },
          { q: "How does remote artifact caching avoid poisoned builds?", a: "Every cache key hashes resolved AST inputs, compiler version, and target env variables before upload." },
          { q: "Are there runtime dependencies added to our production bundle?", a: "Zero. Emitted code is pure standards-compliant ESM with clean source maps." },
        ],
      },
    },
    {
      id: "v2_faq_app_1",
      archetype: "consumer-app",
      content: {
        eyebrow: "HELP & PRIVACY",
        title: "Questions About Sync & Ownership",
        subtitle: "Straight answers before downloading.",
        items: [
          { q: "What stays free without time limits?", a: "Unlimited local notes, offline capture, fast search, and full Markdown exports remain completely free." },
          { q: "Can {{brand}} read my personal entries?", a: "No. Entries encrypt on-device with keys only your paired devices store." },
          { q: "How easy is leaving if I want another tool?", a: "Export a clean ZIP of dated Markdown folders and structured JSON in a single click anytime." },
        ],
      },
    },
    {
      id: "v2_faq_port_1",
      archetype: "portfolio",
      content: {
        eyebrow: "PRACTICE FAQ",
        title: "Working Together",
        subtitle: "Details on availability, code ownership, and sprint structure.",
        items: [
          { q: "Do you handle design only or shipped code as well?", a: "Both. Designing directly in production TypeScript eliminates static mock-to-code translation drift." },
          { q: "How early do we see interactive pages?", a: "Staging URLs open by the end of week one so stakeholders test real mobile and desktop spacing." },
          { q: "Who owns design tokens and code at launch?", a: "Your organization owns 100% of the repository, design tokens, and components with zero proprietary runtime lock-in." },
        ],
      },
    },
    {
      id: "v2_faq_local_1",
      archetype: "local-service",
      content: {
        eyebrow: "HOMEOWNER FAQ",
        title: "Dispatch, Pricing & Warranty",
        subtitle: "Plain answers before booking a local technician.",
        items: [
          { q: "Is the $79 diagnostic fee extra if I approve the repair?", a: "No — when you approve the written flat quote during the visit, 100% of the inspection fee credits toward the job." },
          { q: "Can I get a rough estimate over the phone first?", a: "Our local desk gives realistic price ranges upfront, and your tech locks the exact flat figure after seeing the setup." },
          { q: "What does the 24-month warranty cover?", a: "Both replacement parts installed by our crew and labor workmanship for two full years." },
        ],
      },
    },
    {
      id: "v2_faq_lux_1",
      archetype: "editorial-luxury",
      content: {
        eyebrow: "CARE & PROVENANCE",
        title: "Questions On Materials & Lots",
        subtitle: "Notes on vegetable-tanned grain, monogramming, and servicing.",
        items: [
          { q: "Why does unlacquered leather vary slightly across batches?", a: "Botanical hides retain subtle grain character without heavy plastic paint, allowing deep personal patina." },
          { q: "How does lifetime stitch care work?", a: "Mail pieces back to our studio bench anytime for complimentary thread restitching or edge burnishing." },
          { q: "How long do numbered editions remain in stock?", a: "Each batch is capped at 120 stamped pieces; new lots open quarterly after tannery curing finishes." },
        ],
      },
    },
  ],
  cta: [
    { id: "v2_cta_devtool_1", archetype: "dev-tool", content: { eyebrow: "START IN SECONDS", title: "Cut Build Times Today.", body: "Initialize the typed compiler cleanly in any repository and inspect real trace timings in under two minutes.", button: "Copy Install Command" } },
    { id: "v2_cta_devtool_2", archetype: "dev-tool", content: { eyebrow: "V2.8 RELEASE", title: "Ready For Deterministic CI?", body: "Request the changelog bundle and remote cache starter for your engineering team.", button: "Request Preview Token" } },
    { id: "v2_cta_app_1", archetype: "consumer-app", content: { eyebrow: "CALM CAPTURE", title: "Start Your Quiet Shelf.", body: "Download native apps for iOS, Android, and desktop—free core without expiry or tracking.", button: "Send Download Link" } },
    { id: "v2_cta_app_2", archetype: "consumer-app", content: { eyebrow: "OFFLINE READY", title: "Take Clarity Everywhere.", body: "Try local-first capture today and export clean Markdown whenever you wish.", button: "Get Free Invite" } },
    { id: "v2_cta_port_1", archetype: "portfolio", content: { eyebrow: "Q3–Q4 BOOKINGS", title: "Let's Build Something Distinct.", body: "Share a brief outline of your product and timeline for a direct principal reply within 24 hours.", button: "Start A Conversation" } },
    { id: "v2_cta_port_2", archetype: "portfolio", content: { eyebrow: "SELECTED STUDIO", title: "Ready For Production Craft?", body: "Two fixed-scope sprint slots open for Q3. Request recent case studies or schedule an intro call.", button: "Request Case Dossier" } },
    { id: "v2_cta_local_1", archetype: "local-service", content: { eyebrow: "METRO DISPATCH", title: "Need A Trusted Tech Today?", body: "Call our local desk directly or request a fast written callback with confirmed two-hour arrival.", button: "Call Dispatch Now" } },
    { id: "v2_cta_local_2", archetype: "local-service", content: { eyebrow: "UPFRONT GUARANTEE", title: "Get An Honest Flat Quote.", body: "No vague hourly clocks or weekend surprises—backed by our 24-month written warranty.", button: "Book Local Visit" } },
    { id: "v2_cta_lux_1", archetype: "editorial-luxury", content: { eyebrow: "EDITION IV", title: "Reserve From Lot No. 04.", body: "Inspect full material specifications or arrange a private viewing with our studio concierge.", button: "Request Private Lookbook" } },
    { id: "v2_cta_lux_2", archetype: "editorial-luxury", content: { eyebrow: "SMALL BATCH ATELIER", title: "Craft Meant To Stay With You.", body: "Explore numbered botanical leather and brass objects backed by lifetime workshop repair.", button: "Arrange Viewing" } },
  ],
  footer: [
    { id: "v2_foot_devtool_1", archetype: "dev-tool", content: { tagline: "{{brand}} · Deterministic TypeScript tooling & open-core build systems." } },
    { id: "v2_foot_devtool_2", archetype: "dev-tool", content: { tagline: "{{brand}} v2.8 · MIT licensed core built with zero transitive bloat." } },
    { id: "v2_foot_app_1", archetype: "consumer-app", content: { tagline: "{{brand}} · Calm offline-first notes with private device encryption." } },
    { id: "v2_foot_app_2", archetype: "consumer-app", content: { tagline: "{{brand}} · Native iOS, Android & desktop · Plain Markdown always." } },
    { id: "v2_foot_port_1", archetype: "portfolio", content: { tagline: "{{brand}} · Independent design & systems practice led by {{partnerName}}." } },
    { id: "v2_foot_port_2", archetype: "portfolio", content: { tagline: "{{brand}} · Editorial web craft & design token engineering." } },
    { id: "v2_foot_local_1", archetype: "local-service", content: { tagline: "{{brand}} · Licensed neighborhood repairs, upfront quotes & 24-mo warranty." } },
    { id: "v2_foot_local_2", archetype: "local-service", content: { tagline: "{{brand}} · Same-day metro dispatch · Honest flat-rate service." } },
    { id: "v2_foot_lux_1", archetype: "editorial-luxury", content: { tagline: "{{brand}} · Small-batch botanical leather, Belgian linen & cast brass." } },
    { id: "v2_foot_lux_2", archetype: "editorial-luxury", content: { tagline: "{{brand}} · Numbered atelier editions · Lifetime stitch stewardship." } },
  ],
};

export function pickArchetypeEntry<T>(
  pool: readonly ArchetypePoolEntry<T>[],
  archetype: NonWebinarArchetype,
  pickFn: <U>(arr: readonly U[]) => U
): { id: string; content: T } {
  const matches = pool.filter((e) => e.archetype === archetype);
  return pickFn(matches.length > 0 ? matches : pool);
}
