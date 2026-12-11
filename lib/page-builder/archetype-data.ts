import type { Archetype, CtaMode } from "./types";

export interface ArchetypeWidgetBundle {
  ctaMode: CtaMode;
  trustLine: string;
  disclaimer: string;
  rotatingFallbacks: readonly string[];
  headlineAnnotation: string;
  sealRingText: string;
  sealCenterLabel: string;
  heroMetaRight: string;
  scrollExpandBadge: string;
  scrollExpandTags: readonly string[];
  ticketHeader: string;
  ticketSubtitlePrefix: string;
  ticketCta: string;
  ticketSpecs: readonly { label: string; kind: "a" | "b" | "c" }[];
  stickers: readonly { text: string; tilt: string }[];
  marqueeItems: readonly string[];
  curvedItems: readonly string[];
  keywords: readonly string[];
  skillMix: {
    eyebrow: string;
    unitLabel: string;
    tabs: readonly [string, string];
    columns: Record<string, { id: string; title: string; segments: { label: string; mins: number }[] }[]>;
  };
  syllabusMeter: {
    eyebrow: string;
    summaryLabel: string;
    slices: readonly { id: string; name: string; percent: number; summary: string }[];
  };
  courseCompare: {
    leftBadge: string;
    leftTitle: string;
    leftCost: string;
    leftPoints: readonly string[];
    rightBadge: string;
    rightTitle: string;
    rightCost: string;
    rightPoints: readonly string[];
  };
  deliverables: {
    badge: string;
    items: readonly { id: string; title: string; detail: string; kind: "live" | "sheet" | "guide" }[];
  };
  disciplineCurve: {
    eyebrow: string;
    ariaLabel: string;
    milestones: readonly { step: string; label: string; clarity: number }[];
  };
  elasticStages: readonly { id: string; label: string; focus: string; takeaways: readonly string[] }[];
  flashcards: readonly { topic: string; mistake: string; principle: string }[];
  beforeAfter: {
    header: string;
    beforeLabel: string;
    afterLabel: string;
    beforeTitle: string;
    beforePoints: readonly string[];
    afterTitle: string;
    afterPoints: readonly string[];
  };
  outcomeChecklist: {
    eyebrow: string;
    heading: string;
    doneText: string;
    items: readonly string[];
  };
  agenda: readonly { slot: string; title: string; detail: string }[];
  flowNodes: readonly { id: string; step: string; title: string; detail: string; tag: string }[];
  orbitItems: readonly { id: string; label: string; title: string; detail: string }[];
  deckCards: readonly { id: string; tag: string; title: string; summary: string }[];
  form: {
    badge: string;
    title: string;
    subtitle: string;
    submitLabel: string;
    trustNote: string;
    emailPlaceholder: string;
    callLabel: string;
    callNumber: string;
    ctaHref: string;
  };
  faqs: readonly { q: string; a: string }[];
}

export const NEUTRAL_WIDGET_DEFAULTS: ArchetypeWidgetBundle = {
  ctaMode: "button",
  trustLine: "Built with clarity & verifiable craft",
  disclaimer: "All specifications, deliverables, and response standards are documented directly on page.",
  rotatingFallbacks: ["With Precision", "At Scale", "Without Friction"],
  headlineAnnotation: "SYSTEM SPECIFICATION",
  sealRingText: "VERIFIED CRAFT • DIRECT ACCESS • ",
  sealCenterLabel: "NEW",
  heroMetaRight: "EDITION · 2025",
  scrollExpandBadge: "INSIDE THE SYSTEM",
  scrollExpandTags: ["Modular Specs", "Zero Bloat", "Open Documentation"],
  ticketHeader: "ACCESS PASS · DIRECT",
  ticketSubtitlePrefix: "Prepared by",
  ticketCta: "Inspect Specs",
  ticketSpecs: [
    { label: "Fast Setup", kind: "a" },
    { label: "Direct Support", kind: "b" },
    { label: "Clear Terms", kind: "c" },
  ],
  stickers: [
    { text: "Zero Hidden Tiers", tilt: "-1.5deg" },
    { text: "Sub-50ms Latency", tilt: "1.2deg" },
    { text: "Open Spec", tilt: "-1deg" },
    { text: "Direct SLA", tilt: "1.5deg" },
  ],
  marqueeItems: ["Modular Core", "Typed Contracts", "Zero Dependencies", "Edge Ready", "Audit Trail", "Open API"],
  curvedItems: ["CRAFTED SYSTEMS", "CLEAR SCOPE", "MEASURED SPEED", "BUILT TO LAST", "NO FILLER"],
  keywords: ["Architecture", "Throughput", "Determinism", "Clarity", "Telemetry", "Isolation", "Latency", "Resilience"],
  skillMix: {
    eyebrow: "EXECUTION PROFILE",
    unitLabel: "ms budget",
    tabs: ["Baseline", "Under Load"],
    columns: {
      Baseline: [
        { id: "c1", title: "Parse", segments: [{ label: "Lexer", mins: 4 }, { label: "AST", mins: 6 }, { label: "Check", mins: 3 }] },
        { id: "c2", title: "Plan", segments: [{ label: "Lexer", mins: 3 }, { label: "AST", mins: 9 }, { label: "Check", mins: 4 }] },
        { id: "c3", title: "Emit", segments: [{ label: "Lexer", mins: 2 }, { label: "AST", mins: 7 }, { label: "Check", mins: 6 }] },
        { id: "c4", title: "Verify", segments: [{ label: "Lexer", mins: 2 }, { label: "AST", mins: 5 }, { label: "Check", mins: 5 }] },
      ],
      "Under Load": [
        { id: "c1", title: "Parse", segments: [{ label: "Lexer", mins: 6 }, { label: "AST", mins: 8 }, { label: "Check", mins: 4 }] },
        { id: "c2", title: "Plan", segments: [{ label: "Lexer", mins: 4 }, { label: "AST", mins: 12 }, { label: "Check", mins: 6 }] },
        { id: "c3", title: "Emit", segments: [{ label: "Lexer", mins: 3 }, { label: "AST", mins: 9 }, { label: "Check", mins: 8 }] },
        { id: "c4", title: "Verify", segments: [{ label: "Lexer", mins: 3 }, { label: "AST", mins: 7 }, { label: "Check", mins: 7 }] },
      ],
    },
  },
  syllabusMeter: {
    eyebrow: "WEIGHT ALLOCATION",
    summaryLabel: "Balanced Core Footprint",
    slices: [
      { id: "core", name: "Core Runtime", percent: 40, summary: "Zero external runtime bloat" },
      { id: "io", name: "Data Pipeline", percent: 28, summary: "Typed validation at boundaries" },
      { id: "ui", name: "Interface Layer", percent: 20, summary: "Accessible keyboard-first controls" },
      { id: "ops", name: "Observability", percent: 12, summary: "Deterministic replayable traces" },
    ],
  },
  courseCompare: {
    leftBadge: "STANDARD APPROACH",
    leftTitle: "This Structured System",
    leftCost: "Included",
    leftPoints: ["Single unified contract across layers", "Zero third-party vendor lock-in", "Deterministic output by default"],
    rightBadge: "LEGACY WORKAROUND",
    rightTitle: "Ad-Hoc Patchwork",
    rightCost: "Ongoing Drag",
    rightPoints: ["Fragmented scripts and manual glue", "Inconsistent token overrides", "Brittle edge-case handoffs"],
  },
  deliverables: {
    badge: "INCLUDED IN SCOPE",
    items: [
      { id: "d1", kind: "live", title: "Core Runtime Package", detail: "Zero external dependencies required" },
      { id: "d2", kind: "sheet", title: "Specification Matrix", detail: "Versioned schema and field reference" },
      { id: "d3", kind: "guide", title: "Migration Checklist", detail: "Step-by-step rollout verification" },
    ],
  },
  disciplineCurve: {
    eyebrow: "STABILITY TRAJECTORY",
    ariaLabel: "Consistency progression across deployment stages",
    milestones: [
      { step: "Stage 01", label: "Baseline audit", clarity: 24 },
      { step: "Stage 02", label: "Contract lock", clarity: 48 },
      { step: "Stage 03", label: "Edge hardening", clarity: 72 },
      { step: "Stage 04", label: "Trace replay", clarity: 88 },
      { step: "Stage 05", label: "Production SLA", clarity: 97 },
    ],
  },
  elasticStages: [
    { id: "s1", label: "1. Foundation", focus: "Deterministic constraints before execution.", takeaways: ["Explicit schemas at entry", "Predictable token cascade", "Clean fallback paths"] },
    { id: "s2", label: "2. Composition", focus: "Composable blocks that respect visual hierarchy.", takeaways: ["Contrast-checked surfaces", "Zero layout collision", "Single focal moment"] },
    { id: "s3", label: "3. Verification", focus: "Automated checks across viewports and seeds.", takeaways: ["Static + browser checks", "Mobile overflow guard", "Reproducible builds"] },
  ],
  flashcards: [
    { topic: "Scope Control", mistake: "Adding custom exceptions for every new page layout.", principle: "Encode constraints once in the shared grammar and validate early." },
    { topic: "Visual Rhythm", mistake: "Giving every band equal padding, shadows, and accent density.", principle: "Reserve high contrast for one signature moment and keep supporting bands quiet." },
    { topic: "Maintenance", mistake: "Coupling marketing copy inside interactive widget components.", principle: "Pass structured data via props so widgets adapt cleanly across domains." },
  ],
  beforeAfter: {
    header: "Architecture Comparison",
    beforeLabel: "BEFORE",
    afterLabel: "AFTER",
    beforeTitle: "Unstructured Setup",
    beforePoints: ["Manual overrides across files", "No shared contrast or rhythm rules", "Slow regression checks"],
    afterTitle: "Structured System",
    afterPoints: ["Seeded deterministic selection", "Contrast-verified light and dark bands", "Automated layout validation"],
  },
  outcomeChecklist: {
    eyebrow: "READINESS CHECK",
    heading: "Core guarantees verified",
    doneText: "All checks verified.",
    items: ["Strict schema validation on input", "Zero horizontal scroll at 390px", "Keyboard & reduced-motion parity", "Deterministic seed reproducibility"],
  },
  agenda: [
    { slot: "PHASE 01", title: "Discovery & Brief Mapping", detail: "Capture constraints, tone, audience, and primary conversion goal." },
    { slot: "PHASE 02", title: "Art Direction & Contrast", detail: "Lock typography scale, dark/light surface family, and strict accent budget." },
    { slot: "PHASE 03", title: "Rhythm Assembly", detail: "Place one primary moment, quiet reading bands, and an inverted contrast anchor." },
    { slot: "PHASE 04", title: "Verification & Ship", detail: "Validate contrast, mobile height, and uniqueness invariants cleanly." },
  ],
  flowNodes: [
    { id: "n1", step: "01", title: "Ingest Brief", detail: "Normalize offer, tone, and call-to-action mode.", tag: "INPUT" },
    { id: "n2", step: "02", title: "Solve Layout", detail: "Match compatible templates and variant axes.", tag: "SOLVER" },
    { id: "n3", step: "03", title: "Render & Verify", detail: "Emit accessible, contrast-safe responsive HTML.", tag: "OUTPUT" },
  ],
  orbitItems: [
    { id: "o1", label: "01 · SPEED", title: "Zero Runtime Overhead", detail: "Built with native CSS, SVG, and lightweight DOM transitions." },
    { id: "o2", label: "02 · SCALE", title: "Oversized Hierarchy", detail: "Fluid typography that anchors the fold immediately." },
    { id: "o3", label: "03 · CONTRAST", title: "Verified Surfaces", detail: "WCAG-checked accent pairings across light and dark modes." },
    { id: "o4", label: "04 · ACCESS", title: "Keyboard & Motion Safe", detail: "Reduced-motion static fallbacks and clean focus management." },
  ],
  deckCards: [
    { id: "m1", tag: "PILLAR 01", title: "Deterministic Build", summary: "Predictable output from any seed with zero external dependencies." },
    { id: "m2", tag: "PILLAR 02", title: "Adaptive Surfaces", summary: "Light, obsidian dark, and inverted bands paired by contrast rules." },
    { id: "m3", tag: "PILLAR 03", title: "Accessible Controls", summary: "Tested touch targets, semantic headings, and crisp focus rings." },
  ],
  form: {
    badge: "GET UPDATES",
    title: "Stay in the loop",
    subtitle: "Leave your email for release notes and direct access.",
    submitLabel: "Subscribe",
    trustNote: "No spam · Unsubscribe anytime",
    emailPlaceholder: "you@company.com",
    callLabel: "Call Direct",
    callNumber: "+1 (555) 014-8920",
    ctaHref: "#offer",
  },
  faqs: [
    { q: "How long does setup take?", a: "Most teams complete initial configuration in under five minutes with sensible defaults out of the box." },
    { q: "Are updates and documentation included?", a: "Yes — complete changelog access, versioned specs, and migration guides are included." },
    { q: "Can we customize visual tokens later?", a: "Every color, typography pairing, and layout variant can be updated without rewriting content." },
  ],
};

const BUNDLES: Record<Archetype, ArchetypeWidgetBundle> = {
  webinar: {
    ctaMode: "form",
    trustLine: "100% Free · Live Interactive Cohort",
    disclaimer: "Educational session only. Please review all disclosures provided by the host before participating.",
    rotatingFallbacks: ["With Structure", "Step By Step", "Live With Q&A"],
    headlineAnnotation: "LIVE SESSION ARCHITECTURE",
    sealRingText: "FREE LIVE SESSION • OPEN Q&A • ",
    sealCenterLabel: "FREE",
    heroMetaRight: "FORMAT · LIVE INTERACTIVE",
    scrollExpandBadge: "LIVE SESSION PREVIEW",
    scrollExpandTags: ["Live Walkthrough", "Open Q&A", "Free Entry"],
    ticketHeader: "ADMIT ONE · LIVE WORKSHOP",
    ticketSubtitlePrefix: "Hosted live by",
    ticketCta: "Free Pass",
    ticketSpecs: [
      { label: "Live Stream", kind: "a" },
      { label: "Open Q&A", kind: "b" },
      { label: "Free Seat", kind: "c" },
    ],
    stickers: [
      { text: "100% Free Entry", tilt: "-2deg" },
      { text: "Live Open Q&A", tilt: "1.5deg" },
      { text: "Worksheet Included", tilt: "-1deg" },
      { text: "Practical Framework", tilt: "2deg" },
    ],
    marqueeItems: ["Structured Method", "Practical Walkthrough", "Checklist Templates", "Live Case Reviews", "Open Q&A", "Step-by-Step Recap"],
    curvedItems: ["CLEAR METHOD", "LIVE WALKTHROUGH", "STRUCTURED NOTES", "OPEN Q&A", "NO FLUFF"],
    keywords: ["Clarity", "Execution", "Discipline", "Checklists", "Live Review", "Open Q&A", "Foundations", "Consistency"],
    skillMix: {
      eyebrow: "WORKSHOP BREAKDOWN",
      unitLabel: "min",
      tabs: ["Core", "Extended"],
      columns: {
        Core: [
          { id: "w1", title: "Part 1", segments: [{ label: "Concepts", mins: 15 }, { label: "Examples", mins: 10 }, { label: "Practice", mins: 5 }] },
          { id: "w2", title: "Part 2", segments: [{ label: "Concepts", mins: 10 }, { label: "Examples", mins: 18 }, { label: "Practice", mins: 7 }] },
          { id: "w3", title: "Part 3", segments: [{ label: "Concepts", mins: 8 }, { label: "Examples", mins: 12 }, { label: "Practice", mins: 15 }] },
          { id: "w4", title: "Q&A", segments: [{ label: "Concepts", mins: 5 }, { label: "Examples", mins: 15 }, { label: "Practice", mins: 10 }] },
        ],
        Extended: [
          { id: "w1", title: "Part 1", segments: [{ label: "Concepts", mins: 18 }, { label: "Examples", mins: 14 }, { label: "Practice", mins: 8 }] },
          { id: "w2", title: "Part 2", segments: [{ label: "Concepts", mins: 12 }, { label: "Examples", mins: 22 }, { label: "Practice", mins: 10 }] },
          { id: "w3", title: "Part 3", segments: [{ label: "Concepts", mins: 10 }, { label: "Examples", mins: 15 }, { label: "Practice", mins: 18 }] },
          { id: "w4", title: "Q&A", segments: [{ label: "Concepts", mins: 5 }, { label: "Examples", mins: 18 }, { label: "Practice", mins: 15 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "CURRICULUM SPLIT",
      summaryLabel: "Complete Live Syllabus",
      slices: [
        { id: "s1", name: "Core Mental Model", percent: 35, summary: "First principles without jargon" },
        { id: "s2", name: "Real Walkthroughs", percent: 30, summary: "Live annotated examples step by step" },
        { id: "s3", name: "Action Checklist", percent: 20, summary: "Printable repeatable routine" },
        { id: "s4", name: "Open Q&A", percent: 15, summary: "Direct answers to attendee questions" },
      ],
    },
    courseCompare: {
      leftBadge: "RECOMMENDED",
      leftTitle: "Guided Live Session",
      leftCost: "Free · Live",
      leftPoints: ["Linear 4-part structured curriculum", "Printable practice checklist", "Direct live feedback during Q&A"],
      rightBadge: "COMMON TRAP",
      rightTitle: "Scattered Self-Study",
      rightCost: "Trial & Error",
      rightPoints: ["Conflicting clips without order", "No structured execution checklist", "Zero live feedback on questions"],
    },
    deliverables: {
      badge: "INCLUDED WITH SEAT",
      items: [
        { id: "d1", kind: "live", title: "Live Interactive Seat", detail: "Direct session access + live Q&A" },
        { id: "d2", kind: "sheet", title: "Action Worksheet", detail: "Downloadable step-by-step guide" },
        { id: "d3", kind: "guide", title: "Session Recap Notes", detail: "Key frameworks summarized clearly" },
      ],
    },
    disciplineCurve: NEUTRAL_WIDGET_DEFAULTS.disciplineCurve,
    elasticStages: NEUTRAL_WIDGET_DEFAULTS.elasticStages,
    flashcards: NEUTRAL_WIDGET_DEFAULTS.flashcards,
    beforeAfter: NEUTRAL_WIDGET_DEFAULTS.beforeAfter,
    outcomeChecklist: NEUTRAL_WIDGET_DEFAULTS.outcomeChecklist,
    agenda: NEUTRAL_WIDGET_DEFAULTS.agenda,
    flowNodes: NEUTRAL_WIDGET_DEFAULTS.flowNodes,
    orbitItems: NEUTRAL_WIDGET_DEFAULTS.orbitItems,
    deckCards: NEUTRAL_WIDGET_DEFAULTS.deckCards,
    form: {
      badge: "FREE REGISTRATION",
      title: "Reserve your seat",
      subtitle: "Enter your details below to receive joining confirmation.",
      submitLabel: "Confirm Registration",
      trustNote: "Free Live Session · Instant Confirmation",
      emailPlaceholder: "you@example.com",
      callLabel: "Support Desk",
      callNumber: "+1 (555) 019-2800",
      ctaHref: "#lead-form",
    },
    faqs: NEUTRAL_WIDGET_DEFAULTS.faqs,
  },

  "dev-tool": {
    ctaMode: "email",
    trustLine: "MIT Licensed · v2.8 Release · Zero External Deps",
    disclaimer: "Open specification & reproducible benchmarks. Built for engineering teams.",
    rotatingFallbacks: ["In Sub-5ms", "With Zero Deps", "At Edge Scale"],
    headlineAnnotation: "CLI & SDK RUNTIME · v2.8",
    sealRingText: "OPEN SPEC • DETERMINISTIC CLI • ZERO DEPS • ",
    sealCenterLabel: "CLI",
    heroMetaRight: "BUILD · v2.8.4 PASSING",
    scrollExpandBadge: "SANDBOX TRACE",
    scrollExpandTags: ["TypeScript Native", "Single Binary", "Trace Replay"],
    ticketHeader: "RELEASE MANIFEST · v2.8",
    ticketSubtitlePrefix: "Maintained by",
    ticketCta: "npm i @acme/cli",
    ticketSpecs: [
      { label: "Zero Deps", kind: "a" },
      { label: "Typed AST", kind: "b" },
      { label: "1.4ms Cold", kind: "c" },
    ],
    stickers: [
      { text: "Zero Runtime Bloat", tilt: "-1deg" },
      { text: "Full Type Inference", tilt: "1deg" },
      { text: "Deterministic Lockfile", tilt: "-1.5deg" },
      { text: "Edge Compatible", tilt: "1deg" },
    ],
    marqueeItems: ["npx build --watch", "Zero Config AST", "Typed Schemas", "Incremental Graph", "Sub-5ms Cold Start", "Open Source Core"],
    curvedItems: ["TYPED PIPELINES", "SINGLE BINARY", "ZERO MAGIC", "REPRODUCIBLE BUILDS", "LOCAL FIRST"],
    keywords: ["Compiler", "AST Cache", "Lockfile", "Tree-Shake", "Typecheck", "Source Maps", "Incremental", "Daemon"],
    skillMix: {
      eyebrow: "PIPELINE LATENCY (MS)",
      unitLabel: "ms total",
      tabs: ["Warm Cache", "Cold Build"],
      columns: {
        "Warm Cache": [
          { id: "d1", title: "Parse", segments: [{ label: "Lexer", mins: 2 }, { label: "AST", mins: 3 }, { label: "Types", mins: 2 }] },
          { id: "d2", title: "Graph", segments: [{ label: "Lexer", mins: 1 }, { label: "AST", mins: 4 }, { label: "Types", mins: 3 }] },
          { id: "d3", title: "Bundle", segments: [{ label: "Lexer", mins: 1 }, { label: "AST", mins: 5 }, { label: "Types", mins: 2 }] },
          { id: "d4", title: "Emit", segments: [{ label: "Lexer", mins: 1 }, { label: "AST", mins: 2 }, { label: "Types", mins: 2 }] },
        ],
        "Cold Build": [
          { id: "d1", title: "Parse", segments: [{ label: "Lexer", mins: 6 }, { label: "AST", mins: 9 }, { label: "Types", mins: 7 }] },
          { id: "d2", title: "Graph", segments: [{ label: "Lexer", mins: 3 }, { label: "AST", mins: 11 }, { label: "Types", mins: 8 }] },
          { id: "d3", title: "Bundle", segments: [{ label: "Lexer", mins: 2 }, { label: "AST", mins: 14 }, { label: "Types", mins: 6 }] },
          { id: "d4", title: "Emit", segments: [{ label: "Lexer", mins: 2 }, { label: "AST", mins: 6 }, { label: "Types", mins: 4 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "BINARY BUDGET",
      summaryLabel: "Minimal Runtime Surface",
      slices: [
        { id: "lexer", name: "Incremental Lexer", percent: 38, summary: "Parallel UTF-8 byte scanning" },
        { id: "planner", name: "Dependency Graph", percent: 27, summary: "Content-addressed artifact keys" },
        { id: "emitter", name: "Chunk Emitter", percent: 22, summary: "Dead-code elimination + maps" },
        { id: "cli", name: "CLI & Reporter", percent: 13, summary: "Structured JSON diagnostics" },
      ],
    },
    courseCompare: {
      leftBadge: "THIS TOOLCHAIN",
      leftTitle: "Single Deterministic Engine",
      leftCost: "MIT · Open Source",
      leftPoints: ["Incremental artifact caching out of the box", "Zero transitive dependency conflicts", "Exact stack traces with mapped columns"],
      rightBadge: "LEGACY STACK",
      rightTitle: "Chained Task Runners",
      rightCost: "Slow CI Cycles",
      rightPoints: ["Five config files to sync manually", "Cold rebuilds on minor branch switches", "Opaque bundler plugin race conditions"],
    },
    deliverables: {
      badge: "SHIPPING ARTIFACTS",
      items: [
        { id: "dt1", kind: "live", title: "Native CLI & Watch Daemon", detail: "macOS, Linux, and Windows binaries" },
        { id: "dt2", kind: "sheet", title: "TypeScript SDK & Schemas", detail: "Strict ESM types with zero any leaks" },
        { id: "dt3", kind: "guide", title: "CI Cache Adapter", detail: "Drop-in GitHub Actions & remote store" },
      ],
    },
    disciplineCurve: {
      eyebrow: "CACHE HIT CONVERGENCE",
      ariaLabel: "Incremental build speed improvement across commits",
      milestones: [
        { step: "v2.0", label: "Unindexed baseline", clarity: 22 },
        { step: "v2.2", label: "Parallel AST scan", clarity: 48 },
        { step: "v2.4", label: "Hash graph reuse", clarity: 71 },
        { step: "v2.6", label: "Remote layer sync", clarity: 86 },
        { step: "v2.8", label: "Sub-10ms hot rebuild", clarity: 96 },
      ],
    },
    elasticStages: [
      { id: "e1", label: "1. Install", focus: "One command to initialize config and lockfile.", takeaways: ["Auto-detects workspace packages", "Generates strict tsconfig defaults", "Zero postinstall scripts"] },
      { id: "e2", label: "2. Develop", focus: "Instant HMR & filesystem watcher with low CPU usage.", takeaways: ["Scoped graph invalidation", "Inline compiler diagnostics", "Readable terminal diffs"] },
      { id: "e3", label: "3. Deploy", focus: "Reproducible tarballs & signed manifests in CI.", takeaways: ["Hermetic output hashes", "Source-map upload hooks", "Zero-downtime health probe"] },
    ],
    flashcards: [
      { topic: "Lockfiles", mistake: "Resolving floating semver ranges fresh inside every CI job.", principle: "Hash inputs once and replay verified artifacts from immutable storage." },
      { topic: "Diagnostics", mistake: "Buried 80-line wrapper stack traces with generated line numbers.", principle: "Surface exact user-code spans with actionable fix hints inline." },
      { topic: "Plugins", mistake: "Loading unbounded runtime middleware in hot request paths.", principle: "Compile hooks statically at build time before deploy." },
    ],
    beforeAfter: {
      header: "Pipeline Diff",
      beforeLabel: "LEGACY CI",
      afterLabel: "V2 ENGINE",
      beforeTitle: "4m 18s Uncached Build",
      beforePoints: ["Sequential JS transforms per workspace", "140+ transitive npm packages", "Fragile environment-dependent output"],
      afterTitle: "11s Incremental Release",
      afterPoints: ["Parallel content-hashed build graph", "Zero runtime dependencies", "Bit-for-bit reproducible bundles"],
    },
    outcomeChecklist: {
      eyebrow: "CI READINESS",
      heading: "Production checks automated",
      doneText: "All release checks green.",
      items: ["Strict zero-warning typecheck", "Deterministic hash verification", "Bundle budget within 18 KB", "Tree-shakeable ESM exports"],
    },
    agenda: [
      { slot: "STEP 01", title: "npm install -D @acme/engine", detail: "Add the single static binary without modifying global runtime tools." },
      { slot: "STEP 02", title: "acme init --strict", detail: "Inspect workspace targets and write a minimal readable manifest." },
      { slot: "STEP 03", title: "acme dev --trace", detail: "Run incremental local rebuilds with live timing telemetry." },
      { slot: "STEP 04", title: "acme build --verify", detail: "Emit signed production chunks ready for edge or container deployment." },
    ],
    flowNodes: [
      { id: "fn1", step: "01", title: "Scan Source Graph", detail: "Hash AST imports cleanly across workspace boundaries.", tag: "INDEX" },
      { id: "fn2", step: "02", title: "Resolve Diffs", detail: "Rebuild only modified leaves instead of the whole tree.", tag: "CACHE" },
      { id: "fn3", step: "03", title: "Emit Signed Build", detail: "Output minimal typed ESM + verified source maps.", tag: "SHIP" },
    ],
    orbitItems: [
      { id: "do1", label: "01 · PARSER", title: "Zero-Copy Token Scanner", detail: "Scans 100k lines of TypeScript without allocating intermediate trees." },
      { id: "do2", label: "02 · CACHE", title: "Remote Artifact Keys", detail: "Share warm builds across laptops and CI runners automatically." },
      { id: "do3", label: "03 · TYPES", title: "End-to-End Inference", detail: "Validate API payloads and client hooks from one schema file." },
      { id: "do4", label: "04 · TRACE", title: "Flamegraph Export", detail: "Inspect every millisecond in Chrome DevTools or terminal view." },
    ],
    deckCards: [
      { id: "dm1", tag: "v2.8.4 · CLI", title: "Incremental Watcher", summary: "Tracks exact file dependencies with sub-millisecond invalidation." },
      { id: "dm2", tag: "v2.8.4 · SDK", title: "Strict Schema Router", summary: "Generates typed handlers and OpenAPI docs from one definition." },
      { id: "dm3", tag: "v2.8.4 · CI", title: "Hermetic Bundler", summary: "Zero external runtime deps and reproducible SHA-256 outputs." },
    ],
    form: {
      badge: "DEVELOPER PREVIEW",
      title: "Get release changelog & token",
      subtitle: "Enter your work email for CLI install credentials and v2.8 release notes.",
      submitLabel: "Request Access",
      trustNote: "Single curl command · MIT Open Core",
      emailPlaceholder: "dev@company.com",
      callLabel: "Talk to Engineering",
      callNumber: "+1 (415) 555-0194",
      ctaHref: "#offer",
    },
    faqs: [
      { q: "Does it require migrating existing build configs?", a: "No. Point the CLI at your existing package directories and keep incremental compatibility." },
      { q: "Can it run completely offline inside CI?", a: "Yes — the binary ships standalone with zero network telemetry or postinstall hooks." },
      { q: "Which runtimes are supported?", a: "Targets Node 20+, Deno, Cloudflare Workers, and standard browser ES modules." },
    ],
  },

  "consumer-app": {
    ctaMode: "email",
    trustLine: "Available on iOS, Android & Desktop · Free Tier",
    disclaimer: "Designed with privacy-first local sync. Export your data anytime.",
    rotatingFallbacks: ["In Seconds", "Every Morning", "Offline Too"],
    headlineAnnotation: "DAILY HABIT COMPANION",
    sealRingText: "PRIVATE BY DEFAULT • OFFLINE READY • ",
    sealCenterLabel: "APP",
    heroMetaRight: "IOS · ANDROID · WEB",
    scrollExpandBadge: "PRODUCT TOUR",
    scrollExpandTags: ["Instant Sync", "Dark & Light", "Zero Ads"],
    ticketHeader: "EARLY ACCESS INVITE",
    ticketSubtitlePrefix: "Crafted by",
    ticketCta: "Download App",
    ticketSpecs: [
      { label: "Offline Sync", kind: "a" },
      { label: "End-to-End", kind: "b" },
      { label: "No Ads", kind: "c" },
    ],
    stickers: [
      { text: "Zero Notification Spam", tilt: "-2deg" },
      { text: "Offline First", tilt: "1.5deg" },
      { text: "Fast Capture", tilt: "-1deg" },
      { text: "Private Export", tilt: "2deg" },
    ],
    marqueeItems: ["Quick Capture", "Smart Reminders", "Weekly Digest", "Encrypted Sync", "Keyboard Shortcuts", "Export JSON"],
    curvedItems: ["QUIET FOCUS", "INSTANT CAPTURE", "CALM REMINDERS", "ZERO CLUTTER", "YOUR DATA"],
    keywords: ["Focus", "Ritual", "Calm", "Streaks", "Widgets", "Cloud Sync", "Export", "Privacy"],
    skillMix: {
      eyebrow: "TIME SAVED WEEKLY",
      unitLabel: "min saved",
      tabs: ["Solo", "Shared"],
      columns: {
        Solo: [
          { id: "ca1", title: "Mon", segments: [{ label: "Plan", mins: 12 }, { label: "Focus", mins: 18 }, { label: "Recap", mins: 6 }] },
          { id: "ca2", title: "Wed", segments: [{ label: "Plan", mins: 10 }, { label: "Focus", mins: 22 }, { label: "Recap", mins: 8 }] },
          { id: "ca3", title: "Fri", segments: [{ label: "Plan", mins: 14 }, { label: "Focus", mins: 20 }, { label: "Recap", mins: 10 }] },
          { id: "ca4", title: "Sun", segments: [{ label: "Plan", mins: 8 }, { label: "Focus", mins: 15 }, { label: "Recap", mins: 12 }] },
        ],
        Shared: [
          { id: "ca1", title: "Mon", segments: [{ label: "Plan", mins: 16 }, { label: "Focus", mins: 24 }, { label: "Recap", mins: 10 }] },
          { id: "ca2", title: "Wed", segments: [{ label: "Plan", mins: 15 }, { label: "Focus", mins: 26 }, { label: "Recap", mins: 12 }] },
          { id: "ca3", title: "Fri", segments: [{ label: "Plan", mins: 18 }, { label: "Focus", mins: 24 }, { label: "Recap", mins: 14 }] },
          { id: "ca4", title: "Sun", segments: [{ label: "Plan", mins: 10 }, { label: "Focus", mins: 18 }, { label: "Recap", mins: 15 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "APP EXPERIENCE",
      summaryLabel: "Built Around Calm Speed",
      slices: [
        { id: "cap", name: "Instant Capture", percent: 40, summary: "Log an idea in two taps" },
        { id: "org", name: "Quiet Triage", percent: 28, summary: "Gentle morning review card" },
        { id: "sync", name: "Local Sync", percent: 20, summary: "Works seamlessly offline on flights" },
        { id: "exp", name: "Clean Export", percent: 12, summary: "Open Markdown & JSON anytime" },
      ],
    },
    courseCompare: {
      leftBadge: "QUIET WORKSPACE",
      leftTitle: "Calm Daily App",
      leftCost: "Free Forever Core",
      leftPoints: ["Opens in under 200ms offline", "Encrypted local-first storage", "Zero streak anxiety or badge clutter"],
      rightBadge: "NOISY TOOLS",
      rightTitle: "Bloated Feeds",
      rightCost: "Attention Tax",
      rightPoints: ["Intrusive popups and upsell banners", "Slow web wrappers draining battery", "Locked proprietary export formats"],
    },
    deliverables: {
      badge: "INCLUDED FREE",
      items: [
        { id: "cd1", kind: "live", title: "iOS, Android & Web Sync", detail: "Seamless handoff across devices" },
        { id: "cd2", kind: "sheet", title: "Custom Morning Digest", detail: "Review only what matters today" },
        { id: "cd3", kind: "guide", title: "One-Click Archive", detail: "Full Markdown & CSV portability" },
      ],
    },
    disciplineCurve: {
      eyebrow: "WEEKLY MOMENTUM",
      ariaLabel: "Routine consistency across four weeks",
      milestones: [
        { step: "Day 1", label: "Two-tap capture", clarity: 25 },
        { step: "Week 1", label: "Morning rhythm", clarity: 52 },
        { step: "Week 2", label: "Quiet inbox", clarity: 70 },
        { step: "Week 3", label: "Weekly review", clarity: 85 },
        { step: "Day 30", label: "Effortless clarity", clarity: 95 },
      ],
    },
    elasticStages: [
      { id: "cs1", label: "1. Capture", focus: "Save links, notes, and voice memos without sorting first.", takeaways: ["Global shortcut on desktop", "Share-sheet capture on mobile", "Automatic metadata tagging"] },
      { id: "cs2", label: "2. Focus", focus: "One uncluttered today view with soft timeboxing.", takeaways: ["Hide future noise until ready", "Calm ambient timer", "Battery-friendly dark theme"] },
      { id: "cs3", label: "3. Reflect", focus: "End-of-week summary generated locally on device.", takeaways: ["Celebrate quiet progress", "Archive stale items automatically", "Export notes cleanly"] },
    ],
    flashcards: [
      { topic: "Daily Planning", mistake: "Filling a 25-item checklist every morning and feeling behind by noon.", principle: "Surface your top three meaningful priorities and park the rest cleanly." },
      { topic: "Notifications", mistake: "Letting every app interrupt deep work with red counters.", principle: "Batch non-urgent reminders into one calm evening window." },
      { topic: "Lock-In", mistake: "Storing years of notes in closed cloud formats you cannot move.", principle: "Keep plain Markdown files synced locally and portable forever." },
    ],
    beforeAfter: {
      header: "Daily Flow",
      beforeLabel: "SCATTERED",
      afterLabel: "CALM SYNC",
      beforeTitle: "40 Open Tabs & Sticky Notes",
      beforePoints: ["Forgotten reminders across apps", "Aggressive red notification badges", "Slow mobile loading on transit"],
      afterTitle: "One Quiet Daily Shelf",
      afterPoints: ["Instant capture in under two seconds", "Gentle scheduled digests only", "Works seamlessly even offline"],
    },
    outcomeChecklist: {
      eyebrow: "PRIVACY & CRAFT",
      heading: "Built for daily trust",
      doneText: "Every safeguard enabled by default.",
      items: ["On-device local encryption", "Instant offline access", "Zero tracking pixels or ad SDKs", "Full Markdown data export"],
    },
    agenda: [
      { slot: "MORNING", title: "Review Three Priorities", detail: "Glance at today's calm slate in under sixty seconds." },
      { slot: "MIDDAY", title: "Capture Without Context Switching", detail: "Drop notes or links fast via hotkey and keep working." },
      { slot: "EVENING", title: "Automatic Wind-Down", detail: "Snooze unfinished cards gently to tomorrow with one swipe." },
      { slot: "SUNDAY", title: "Private Weekly Snapshot", detail: "See what shipped cleanly with zero guilt metrics." },
    ],
    flowNodes: [
      { id: "cn1", step: "01", title: "Quick Capture", detail: "Press shortcut or share sheet from any mobile app.", tag: "INSTANT" },
      { id: "cn2", step: "02", title: "Smart Shelf", detail: "Auto-groups notes, reads, and reminders cleanly.", tag: "LOCAL" },
      { id: "cn3", step: "03", title: "Evening Recap", detail: "One calm digest before shutting down for the day.", tag: "CALM" },
    ],
    orbitItems: [
      { id: "co1", label: "01 · CAPTURE", title: "Voice & Keyboard", detail: "Drop a note from anywhere before the thought slips away." },
      { id: "co2", label: "02 · SYNC", title: "Conflict-Free Offline", detail: "Edit on a plane and sync invisibly when back online." },
      { id: "co3", label: "03 · THEME", title: "Adaptive Ink Mode", detail: "Tuned contrast for late-night reading without harsh glare." },
      { id: "co4", label: "04 · EXPORT", title: "Plain File Portability", detail: "Download clean JSON or Markdown bundles with one click." },
    ],
    deckCards: [
      { id: "cm1", tag: "FEATURE 01", title: "Two-Second Capture", summary: "Launch directly into an uncluttered input card on mobile and desktop." },
      { id: "cm2", tag: "FEATURE 02", title: "Quiet Mode Reminders", summary: "Scheduled summaries replace nagging pings all afternoon." },
      { id: "cm3", tag: "FEATURE 03", title: "Private By Design", summary: "Your notes belong to you with zero data resale or ad profiling." },
    ],
    form: {
      badge: "DOWNLOAD APP",
      title: "Get the invite link",
      subtitle: "Enter your email and we will send your iOS, Android & desktop download links.",
      submitLabel: "Send Download Link",
      trustNote: "Free core plan · iOS, Android & Web",
      emailPlaceholder: "hello@you.com",
      callLabel: "Concierge Support",
      callNumber: "+1 (555) 012-4410",
      ctaHref: "#offer",
    },
    faqs: [
      { q: "Is there a free plan without time limits?", a: "Yes. Core capture, offline sync on two devices, and full export are free without expiration." },
      { q: "Do I need an internet connection?", a: "No. Everything is stored locally first and syncs smoothly once connectivity returns." },
      { q: "How is my privacy protected?", a: "Data is encrypted in transit and at rest, with zero ad trackers or third-party analytics." },
    ],
  },

  portfolio: {
    ctaMode: "button",
    trustLine: "Independent Design & Engineering Practice · Open Q3–Q4",
    disclaimer: "Selected client case studies and independent systems work.",
    rotatingFallbacks: ["With Restraint", "For longevity", "Without Noise"],
    headlineAnnotation: "SELECTED PRACTICE · 2019–2025",
    sealRingText: "SELECTED WORKS • DESIGN & SYSTEMS • ",
    sealCenterLabel: "WORK",
    heroMetaRight: "AVAILABLE · Q3 BOOKINGS",
    scrollExpandBadge: "CASE STUDY REEL",
    scrollExpandTags: ["Systems Architecture", "Brand Identity", "Interactive Craft"],
    ticketHeader: "STUDIO BRIEF · 2025",
    ticketSubtitlePrefix: "Principal:",
    ticketCta: "View Selected Works",
    ticketSpecs: [
      { label: "Principal Led", kind: "a" },
      { label: "4–8 Weeks", kind: "b" },
      { label: "Direct Scope", kind: "c" },
    ],
    stickers: [
      { text: "Principal-Led Craft", tilt: "-1.5deg" },
      { text: "Design + Code", tilt: "1deg" },
      { text: "Small Retainers", tilt: "-1deg" },
      { text: "Fast Handoff", tilt: "1.5deg" },
    ],
    marqueeItems: ["Design Systems", "Editorial Web", "Creative Direction", "Production React", "Typography", "Interactive Prototyping"],
    curvedItems: ["EDITORIAL WEB", "DESIGN SYSTEMS", "CRAFTED MOTION", "PRINCIPAL LED", "LONGEVITY"],
    keywords: ["Grid Systems", "Typography", "Prototyping", "Motion", "Direction", "Tokens", "Accessibility", "Architecture"],
    skillMix: {
      eyebrow: "ENGAGEMENT ALLOCATION",
      unitLabel: "% focus",
      tabs: ["Product Sprint", "Brand Flagship"],
      columns: {
        "Product Sprint": [
          { id: "p1", title: "Audit", segments: [{ label: "Research", mins: 15 }, { label: "Design", mins: 10 }, { label: "Build", mins: 5 }] },
          { id: "p2", title: "System", segments: [{ label: "Research", mins: 5 }, { label: "Design", mins: 20 }, { label: "Build", mins: 10 }] },
          { id: "p3", title: "Ship", segments: [{ label: "Research", mins: 2 }, { label: "Design", mins: 10 }, { label: "Build", mins: 25 }] },
          { id: "p4", title: "Handoff", segments: [{ label: "Research", mins: 3 }, { label: "Design", mins: 8 }, { label: "Build", mins: 12 }] },
        ],
        "Brand Flagship": [
          { id: "p1", title: "Audit", segments: [{ label: "Research", mins: 18 }, { label: "Design", mins: 12 }, { label: "Build", mins: 4 }] },
          { id: "p2", title: "System", segments: [{ label: "Research", mins: 8 }, { label: "Design", mins: 24 }, { label: "Build", mins: 8 }] },
          { id: "p3", title: "Ship", segments: [{ label: "Research", mins: 2 }, { label: "Design", mins: 14 }, { label: "Build", mins: 22 }] },
          { id: "p4", title: "Handoff", segments: [{ label: "Research", mins: 2 }, { label: "Design", mins: 10 }, { label: "Build", mins: 10 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "DISCIPLINE MIX",
      summaryLabel: "End-to-End Studio Delivery",
      slices: [
        { id: "dir", name: "Art Direction", percent: 34, summary: "Type scale, grid, and visual restraint" },
        { id: "eng", name: "Frontend Engineering", percent: 34, summary: "Production components and motion polish" },
        { id: "sys", name: "Design Tokens", percent: 20, summary: "Scalable variables your team owns" },
        { id: "qa", name: "Accessibility QA", percent: 12, summary: "Keyboard, contrast, and fluid mobile checks" },
      ],
    },
    courseCompare: {
      leftBadge: "INDEPENDENT PRACTICE",
      leftTitle: "Direct Principal Collaboration",
      leftCost: "Fixed Scope",
      leftPoints: ["Work directly with the designer shipping the code", "Weekly live staging builds in browser", "Clean repository & design tokens handed over"],
      rightBadge: "TRADITIONAL AGENCY",
      rightTitle: "Multi-Layer Retainers",
      rightCost: "Slow Overhead",
      rightPoints: ["Junior handoffs after initial pitch", "Month-long static deck approvals", "Disjointed design vs code implementation"],
    },
    deliverables: {
      badge: "STUDIO DELIVERABLES",
      items: [
        { id: "pd1", kind: "live", title: "Production Web Repository", detail: "Clean TypeScript + accessible markup" },
        { id: "pd2", kind: "sheet", title: "Design Token & Style Guide", detail: "Variables for color, type & spacing" },
        { id: "pd3", kind: "guide", title: "Editorial Playbook", detail: "Team rules for publishing new pages" },
      ],
    },
    disciplineCurve: {
      eyebrow: "ENGAGEMENT CADENCE",
      ariaLabel: "Project clarity progression across engagement weeks",
      milestones: [
        { step: "Wk 01", label: "Audit & positioning", clarity: 25 },
        { step: "Wk 02", label: "Type & layout studies", clarity: 50 },
        { step: "Wk 03", label: "Interactive prototype", clarity: 72 },
        { step: "Wk 05", label: "Production polish", clarity: 90 },
        { step: "Wk 06", label: "Launch & handoff", clarity: 98 },
      ],
    },
    elasticStages: [
      { id: "ps1", label: "1. Direction", focus: "Establish voice, pacing, and editorial hierarchy.", takeaways: ["Typography pair selection", "Monochrome + rare accent discipline", "Information architecture"] },
      { id: "ps2", label: "2. Prototype", focus: "Test real interactions directly in the browser early.", takeaways: ["Real responsive breakpoints", "Subtle tactile motion", "Sub-second asset budgets"] },
      { id: "ps3", label: "3. Ship", focus: "Clean documented handoff to your engineering team.", takeaways: ["Zero unused CSS or dead code", "WCAG AA contrast signoff", "Post-launch pair review"] },
    ],
    flashcards: [
      { topic: "Identity", mistake: "Mimicking the latest template trend with identical gradients and bento cards.", principle: "Start from the product's voice and let typography carry hierarchy." },
      { topic: "Motion", mistake: "Animating every card on scroll so nothing feels important.", principle: "Reserve kinetic craft for one signature focal moment per page." },
      { topic: "Handoff", mistake: "Delivering Figma files that break on real content lengths.", principle: "Build responsive production components directly alongside copy." },
    ],
    beforeAfter: {
      header: "Practice Comparison",
      beforeLabel: "GENERIC",
      afterLabel: "CURATED",
      beforeTitle: "Template Lookalike Site",
      beforePoints: ["Same rounded 3-card feature blocks", "Generic copy written for placeholders", "Heavy scripts hurting Core Web Vitals"],
      afterTitle: "Editorial Flagship Experience",
      afterPoints: ["Distinct typographic voice and cadence", "Interactive story tailored to your offer", "Crisp performance on mobile & desktop"],
    },
    outcomeChecklist: {
      eyebrow: "HANDOFF CHECKLIST",
      heading: "Every release verified",
      doneText: "Ready for production ship.",
      items: ["Custom typographic scale & rhythm", "Semantic HTML & keyboard navigation", "1440px and 390px visual signoff", "Clean token documentation"],
    },
    agenda: [
      { slot: "WEEK 01", title: "Research & Editorial Framing", detail: "Align on messaging, references, and visual restraint." },
      { slot: "WEEK 02", title: "Live Browser Art Direction", detail: "Explore typography scale and dark/light surfaces with real copy." },
      { slot: "WEEK 03–04", title: "Build & Motion Craft", detail: "Implement responsive sections, subtle transitions, and interactive highlights." },
      { slot: "WEEK 05–06", title: "Polish & Handoff", detail: "Cross-device QA, accessibility review, and team walkthrough." },
    ],
    flowNodes: [
      { id: "pfn1", step: "01", title: "Editorial Brief", detail: "Distill what makes your product distinct in plain language.", tag: "STRATEGY" },
      { id: "pfn2", step: "02", title: "Type & Grid", detail: "Compose generous negative space and decisive display scale.", tag: "SYSTEM" },
      { id: "pfn3", step: "03", title: "Live Production", detail: "Ship fast, accessible pages direct to your repo.", tag: "SHIP" },
    ],
    orbitItems: [
      { id: "po1", label: "01 · ARCHIVE", title: "Meridian Audio — Brand Flagship", detail: "Editorial launch system built with custom spatial audio previews." },
      { id: "po2", label: "02 · PRODUCT", title: "Kestrel DB — Developer Docs", detail: "Minimal documentation & playground balancing high density with calm." },
      { id: "po3", label: "03 · COMMERCE", title: "Sable Atelier — Lookbook", detail: "High-contrast monochrome gallery with restrained seasonal drops." },
      { id: "po4", label: "04 · SYSTEM", title: "Northstar UI — Design Tokens", detail: "Cross-platform light & dark token architecture for 40+ engineers." },
    ],
    deckCards: [
      { id: "pmc1", tag: "CASE 01 · 2025", title: "Meridian Flagship", summary: "Typography-led product launch combining tactile previews with sub-second loads." },
      { id: "pmc2", tag: "CASE 02 · 2024", title: "Kestrel Docs", summary: "Unified dark-mode technical site reducing developer onboarding friction." },
      { id: "pmc3", tag: "CASE 03 · 2024", title: "Vesper Studio", summary: "Architectural portfolio system pairing oversized serif type with quiet case pages." },
    ],
    form: {
      badge: "PROJECT INQUIRY",
      title: "Start a conversation",
      subtitle: "Share your email or timeline for Q3 availability and selected case PDF.",
      submitLabel: "Send Inquiry",
      trustNote: "Direct reply from principal within 24 hours",
      emailPlaceholder: "you@studio.com",
      callLabel: "Book Intro Call",
      callNumber: "+1 (212) 555-0183",
      ctaHref: "#offer",
    },
    faqs: [
      { q: "Do you handle both design and frontend code?", a: "Yes. Every project is designed and built directly in production React and TypeScript." },
      { q: "What does a typical engagement timeline look like?", a: "Focused marketing flagships run 4–6 weeks; full design systems run 6–10 weeks." },
      { q: "Do you take on advisory retainers?", a: "Yes, two advisory slots per quarter for teams refining existing design systems." },
    ],
  },

  "local-service": {
    ctaMode: "call",
    trustLine: "Licensed & Insured · Upfront Flat Pricing · Local Team",
    disclaimer: "Licensed local technicians. Written estimate provided before any work begins.",
    rotatingFallbacks: ["Same Day", "Done Right", "Upfront Rate"],
    headlineAnnotation: "DISPATCH & SERVICE GUARANTEE",
    sealRingText: "LICENSED & INSURED • UPFRONT PRICING • ",
    sealCenterLabel: "24/7",
    heroMetaRight: "SAME-DAY LOCAL DISPATCH",
    scrollExpandBadge: "WORKMANSHIP PREVIEW",
    scrollExpandTags: ["Licensed Crew", "Upfront Quote", "90-Day Guarantee"],
    ticketHeader: "SERVICE DISPATCH · PRIORITY",
    ticketSubtitlePrefix: "Managed by",
    ticketCta: "Book Visit",
    ticketSpecs: [
      { label: "Same-Day", kind: "a" },
      { label: "Upfront Quote", kind: "b" },
      { label: "Insured", kind: "c" },
    ],
    stickers: [
      { text: "Zero Surprise Fees", tilt: "-1.5deg" },
      { text: "Licensed Technicians", tilt: "1deg" },
      { text: "Clean Jobsite Guarantee", tilt: "-1deg" },
      { text: "Fast Local Arrival", tilt: "1.5deg" },
    ],
    marqueeItems: ["Emergency Repair", "Same-Day Dispatch", "Upfront Quotes", "Licensed Pros", "2-Year Warranty", "Neighborhood Crew"],
    curvedItems: ["LOCAL EXPERTS", "UPFRONT QUOTES", "ARRIVE ON TIME", "CLEAN FINISH", "WORK GUARANTEED"],
    keywords: ["Same-Day", "Diagnostics", "Tune-Up", "Installation", "Inspection", "Warranty", "Flat Rate", "Local Crew"],
    skillMix: {
      eyebrow: "TYPICAL SERVICE WINDOW",
      unitLabel: "min",
      tabs: ["Standard Visit", "Full Upgrade"],
      columns: {
        "Standard Visit": [
          { id: "ls1", title: "Inspect", segments: [{ label: "Check", mins: 12 }, { label: "Work", mins: 8 }, { label: "Test", mins: 5 }] },
          { id: "ls2", title: "Repair", segments: [{ label: "Check", mins: 6 }, { label: "Work", mins: 25 }, { label: "Test", mins: 8 }] },
          { id: "ls3", title: "Verify", segments: [{ label: "Check", mins: 5 }, { label: "Work", mins: 10 }, { label: "Test", mins: 12 }] },
          { id: "ls4", title: "Tidy", segments: [{ label: "Check", mins: 4 }, { label: "Work", mins: 6 }, { label: "Test", mins: 5 }] },
        ],
        "Full Upgrade": [
          { id: "ls1", title: "Inspect", segments: [{ label: "Check", mins: 20 }, { label: "Work", mins: 10 }, { label: "Test", mins: 8 }] },
          { id: "ls2", title: "Install", segments: [{ label: "Check", mins: 10 }, { label: "Work", mins: 45 }, { label: "Test", mins: 15 }] },
          { id: "ls3", title: "Calibrate", segments: [{ label: "Check", mins: 8 }, { label: "Work", mins: 20 }, { label: "Test", mins: 20 }] },
          { id: "ls4", title: "Walkthrough", segments: [{ label: "Check", mins: 10 }, { label: "Work", mins: 8 }, { label: "Test", mins: 10 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "SERVICE STANDARD",
      summaryLabel: "Complete Inspection Routine",
      slices: [
        { id: "diag", name: "On-Site Diagnostics", percent: 30, summary: "Pinpoint root issue before quoting" },
        { id: "repair", name: "Precision Work", percent: 40, summary: "OEM parts and clean finish" },
        { id: "safety", name: "Safety & Pressure Test", percent: 20, summary: "Verified before signing off" },
        { id: "clean", name: "Site Cleanup", percent: 10, summary: "Boot covers and spotless workspace" },
      ],
    },
    courseCompare: {
      leftBadge: "OUR LOCAL CREW",
      leftTitle: "Upfront Flat-Rate Service",
      leftCost: "Written Quote First",
      leftPoints: ["Written flat price approved before work starts", "Stocked service vans for one-visit fixes", "Backed by our 24-month workmanship warranty"],
      rightBadge: "UNPREDICTABLE CONTRACTORS",
      rightTitle: "Vague Hourly Billing",
      rightCost: "Surprise Add-Ons",
      rightPoints: ["Open-ended hourly meter watching", "Multiple return trips for standard parts", "No written guarantee on repairs"],
    },
    deliverables: {
      badge: "INCLUDED ON EVERY CALL",
      items: [
        { id: "ld1", kind: "live", title: "On-Site Diagnostic Check", detail: "Full system inspection before work starts" },
        { id: "ld2", kind: "sheet", title: "Written Flat-Rate Quote", detail: "Approve the exact price upfront" },
        { id: "ld3", kind: "guide", title: "24-Month Service Warranty", detail: "Parts and labor covered cleanly" },
      ],
    },
    disciplineCurve: {
      eyebrow: "DISPATCH TIMELINE",
      ariaLabel: "From booking request to completed repair",
      milestones: [
        { step: "0 min", label: "Call or request booked", clarity: 20 },
        { step: "15 min", label: "Technician en route SMS", clarity: 45 },
        { step: "Arrival", label: "Inspection & flat quote", clarity: 70 },
        { step: "Service", label: "Precision fix completed", clarity: 90 },
        { step: "Signoff", label: "Final test & warranty card", clarity: 99 },
      ],
    },
    elasticStages: [
      { id: "ls-1", label: "1. Call or Book", focus: "Talk to a local dispatcher in seconds with no phone trees.", takeaways: ["Confirmed 2-hour arrival window", "Live text update before arrival", "Zero automated runaround"] },
      { id: "ls-2", label: "2. Upfront Quote", focus: "Clear written options before any tool touches your home.", takeaways: ["Flat-rate price book", "Repair vs replace honesty", "Zero hidden dispatch surcharges"] },
      { id: "ls-3", label: "3. Clean Finish", focus: "Tested thoroughly and protected by written warranty.", takeaways: ["Shoe covers & drop cloths", "Verified pressure & safety check", "Paperless receipt + warranty"] },
    ],
    flashcards: [
      { topic: "Pricing", mistake: "Accepting vague hourly estimates without parts breakdown.", principle: "Insist on a written flat-rate quote approved before repairs begin." },
      { topic: "Urgency", mistake: "Waiting on an overflowing leak for a multi-day call back.", principle: "Choose stocked local vans equipped for same-visit completion." },
      { topic: "Coverage", mistake: "Hiring uninsured gig workers for core home systems.", principle: "Verify trade licensing, liability coverage, and labor warranty." },
    ],
    beforeAfter: {
      header: "Service Standard",
      beforeLabel: "TYPICAL CALL",
      afterLabel: "OUR PROMISE",
      beforeTitle: "Late Arrivals & Surprise Invoices",
      beforePoints: ["Unconfirmed 6-hour arrival windows", "Unclear hourly labor estimates", "Messy cleanup left behind"],
      afterTitle: "Punctual Flat-Rate Craft",
      afterPoints: ["Text alert 20 mins before arrival", "Exact upfront price approved first", "Spotless workspace & 2-yr warranty"],
    },
    outcomeChecklist: {
      eyebrow: "SERVICE GUARANTEE",
      heading: "Every visit includes",
      doneText: "Backed by full local guarantee.",
      items: ["Licensed & background-checked technician", "Written upfront price before work begins", "Clean boot covers & workspace tidy-up", "24-month parts and labor guarantee"],
    },
    agenda: [
      { slot: "ARRIVAL", title: "Live En-Route Notification", detail: "Receive a text message with your technician's name and ETA." },
      { slot: "INSPECT", title: "Thorough System Walkthrough", detail: "We diagnose root cause and explain clear options in plain English." },
      { slot: "REPAIR", title: "One-Visit Stocked Completion", detail: "Clean installation or repair using durable commercial-grade components." },
      { slot: "VERIFY", title: "Final Safety Sign-Off", detail: "Full operational test and digital warranty receipt before we leave." },
    ],
    flowNodes: [
      { id: "lfn1", step: "01", title: "Book Slot", detail: "Pick a convenient arrival window or call dispatch directly.", tag: "FAST" },
      { id: "lfn2", step: "02", title: "Approve Quote", detail: "Review transparent flat-rate pricing before work begins.", tag: "UPFRONT" },
      { id: "lfn3", step: "03", title: "Job Complete", detail: "Tested, cleaned, and backed by written local warranty.", tag: "WARRANTY" },
    ],
    orbitItems: [
      { id: "lo1", label: "01 · RESPONSE", title: "Same-Day Emergency Slots", detail: "Priority dispatch reserved daily for urgent neighborhood calls." },
      { id: "lo2", label: "02 · PRICING", title: "Transparent Flat-Rate Book", detail: "Know the total cost upfront—never pay for slow guesswork." },
      { id: "lo3", label: "03 · PARTS", title: "Fully Stocked Service Vans", detail: "Common valves, seals, and controls carried on every truck." },
      { id: "lo4", label: "04 · WARRANTY", title: "24-Month Workmanship", detail: "If anything comes loose, we return and make it right free." },
    ],
    deckCards: [
      { id: "lm1", tag: "ZONE · NORTHSIDE", title: "Same-Day Diagnostics", summary: "Fast arrival across core metro neighborhoods with stocked trucks." },
      { id: "lm2", tag: "PROMISE · FLAT RATE", title: "Written Quote First", summary: "Never worry about ticking hourly clocks or surprise fees." },
      { id: "lm3", tag: "COVERAGE · 24 MO", title: "Insured Local Crew", summary: "Full residential & light commercial coverage backed by warranty." },
    ],
    form: {
      badge: "SAME-DAY DISPATCH",
      title: "Book a local visit",
      subtitle: "Call our dispatch line directly or request a fast written callback.",
      submitLabel: "Request Callback",
      trustNote: "Licensed & insured · Zero obligation quote",
      emailPlaceholder: "name@email.com",
      callLabel: "Call Dispatch Now",
      callNumber: "+1 (555) 234-8910",
      ctaHref: "tel:+15552348910",
    },
    faqs: [
      { q: "Do you charge for estimating the job?", a: "Standard inspection is credited in full toward any approved repair on the same visit." },
      { q: "Are weekend or evening appointments available?", a: "Yes — we keep evening and Saturday dispatch slots open with no surprise night surcharge." },
      { q: "Which neighborhoods do you cover?", a: "Our vans operate across the central metro, Northside, Riverview, and Oakridge districts." },
    ],
  },

  "editorial-luxury": {
    ctaMode: "button",
    trustLine: "Small-Batch Atelier · Numbered Editions · Worldwide Shipping",
    disclaimer: "Crafted to order in small seasonal runs. Complimentary care guide enclosed.",
    rotatingFallbacks: ["In Quiet Form", "With Provenance", "For Permanence"],
    headlineAnnotation: "EDITION IV · ATELIER NOTES",
    sealRingText: "SMALL BATCH • NATURAL MATERIALS • EDITION IV • ",
    sealCenterLabel: "IV",
    heroMetaRight: "COLLECTION · AUTUMN / WINTER",
    scrollExpandBadge: "ATELIER FILM",
    scrollExpandTags: ["Natural Fibers", "Hand-Finished", "Numbered Run"],
    ticketHeader: "PRIVATE VIEWING · EDITION IV",
    ticketSubtitlePrefix: "Curated by",
    ticketCta: "Request Catalogue",
    ticketSpecs: [
      { label: "Small Batch", kind: "a" },
      { label: "Provenance", kind: "b" },
      { label: "Lifetime Care", kind: "c" },
    ],
    stickers: [
      { text: "Numbered Edition", tilt: "-1deg" },
      { text: "Natural Provenance", tilt: "1deg" },
      { text: "Archival Finish", tilt: "-1deg" },
      { text: "Complimentary Repair", tilt: "1deg" },
    ],
    marqueeItems: ["Raw Belgian Linen", "Vegetable-Tanned Hide", "Hand-Turned Brass", "Numbered Stamps", "Lifetime Repair", "Small-Batch Craft"],
    curvedItems: ["QUIET PERMANENCE", "HONEST MATERIALS", "SMALL EDITION", "ATELIER FINISH", "PROVENANCE"],
    keywords: ["Linen", "Patina", "Joinery", "Tactility", "Proportion", "Provenance", "Grain", "Restraint"],
    skillMix: {
      eyebrow: "PRODUCTION HOURS",
      unitLabel: "hrs craft",
      tabs: ["Standard Piece", "Bespoke"],
      columns: {
        "Standard Piece": [
          { id: "el1", title: "Select", segments: [{ label: "Material", mins: 3 }, { label: "Cut", mins: 2 }, { label: "Finish", mins: 1 }] },
          { id: "el2", title: "Pattern", segments: [{ label: "Material", mins: 2 }, { label: "Cut", mins: 5 }, { label: "Finish", mins: 2 }] },
          { id: "el3", title: "Join", segments: [{ label: "Material", mins: 1 }, { label: "Cut", mins: 4 }, { label: "Finish", mins: 6 }] },
          { id: "el4", title: "Burnish", segments: [{ label: "Material", mins: 1 }, { label: "Cut", mins: 2 }, { label: "Finish", mins: 5 }] },
        ],
        Bespoke: [
          { id: "el1", title: "Select", segments: [{ label: "Material", mins: 6 }, { label: "Cut", mins: 3 }, { label: "Finish", mins: 2 }] },
          { id: "el2", title: "Pattern", segments: [{ label: "Material", mins: 3 }, { label: "Cut", mins: 8 }, { label: "Finish", mins: 3 }] },
          { id: "el3", title: "Join", segments: [{ label: "Material", mins: 2 }, { label: "Cut", mins: 6 }, { label: "Finish", mins: 10 }] },
          { id: "el4", title: "Burnish", segments: [{ label: "Material", mins: 2 }, { label: "Cut", mins: 3 }, { label: "Finish", mins: 9 }] },
        ],
      },
    },
    syllabusMeter: {
      eyebrow: "MATERIAL COMPOSITION",
      summaryLabel: "Traceable Atelier Origins",
      slices: [
        { id: "mat", name: "Heritage Textile", percent: 45, summary: "Milled in small European family looms" },
        { id: "hw", name: "Unlacquered Brass", percent: 25, summary: "Develops natural warm patina over years" },
        { id: "st", name: "Saddle Stitch", percent: 20, summary: "Waxed linen thread tensioned by hand" },
        { id: "pk", name: "Archival Wrap", percent: 10, summary: "Unbleached cotton dust pouch" },
      ],
    },
    courseCompare: {
      leftBadge: "ATELIER EDITION",
      leftTitle: "Small-Batch Permanence",
      leftCost: "Edition IV",
      leftPoints: ["Single-origin materials stamped with lot number", "Hand-burnished seams meant for decades of use", "Complimentary lifetime restitch care"],
      rightBadge: "SEASONAL MASS PRODUCTION",
      rightTitle: "Fast Luxury Markup",
      rightCost: "Logo Tax",
      rightPoints: ["Synthetic coatings masking split hides", "Replaced twice a year by seasonal trends", "Non-repairable glued construction"],
    },
    deliverables: {
      badge: "ACCOMPANYING OBJECTS",
      items: [
        { id: "ed1", kind: "live", title: "Numbered Edition Piece", detail: "Individually stamped and inspected" },
        { id: "ed2", kind: "sheet", title: "Provenance Ledger Card", detail: "Mill origin, artisan mark & lot date" },
        { id: "ed3", kind: "guide", title: "Unbleached Dust Bag & Balm", detail: "Seasonal conditioning care set" },
      ],
    },
    disciplineCurve: {
      eyebrow: "PATINA EVOLUTION",
      ariaLabel: "Material character deepening over years of ownership",
      milestones: [
        { step: "Year 0", label: "Crisp matte grain", clarity: 28 },
        { step: "Year 1", label: "Softened crease memory", clarity: 50 },
        { step: "Year 3", label: "Warm amber sheen", clarity: 72 },
        { step: "Year 7", label: "Burnished heirloom tone", clarity: 88 },
        { step: "Year 15", label: "Distinct personal signature", clarity: 98 },
      ],
    },
    elasticStages: [
      { id: "es1", label: "1. Provenance", focus: "Every hide and weave traced directly to its mill.", takeaways: ["Vegetable tannins free of harsh chrome", "Dense long-staple natural yarn", "Lot provenance stamped inside"] },
      { id: "es2", label: "2. Construction", focus: "Built cleanly so seams can always be maintained.", takeaways: ["Zero synthetic plastic stiffeners", "Reinforced stress points", "Hand-finished raw edges"] },
      { id: "es3", label: "3. Stewardship", focus: "Designed to improve calmly over years of carry.", takeaways: ["Lifetime workshop repair", "Seasonal conditioning balm", "Private collector notes"] },
    ],
    flashcards: [
      { topic: "Finish", mistake: "Thick plasticized paints sprayed to look uniform under showroom lamps.", principle: "Open full-grain surfaces that breathe and build authentic patina." },
      { topic: "Hardware", mistake: "Plated zinc alloys that chip after one winter of friction.", principle: "Solid sand-cast brass that mellows evenly over decades." },
      { topic: "Quantity", mistake: "Overproducing warehouses full of discounted leftovers.", principle: "Numbered seasonal drops shaped thoughtfully in small batches." },
    ],
    beforeAfter: {
      header: "Material Honesty",
      beforeLabel: "DISPOSABLE",
      afterLabel: "ARCHIVAL",
      beforeTitle: "Glued Seasonal Consumer Goods",
      beforePoints: ["Painted splits hiding thin fibers", "Brittle synthetic linings", "Discarded when coatings peel"],
      afterTitle: "Heirloom Small-Batch Objects",
      afterPoints: ["Unaltered full-grain botanical leather", "Saddle-stitched waxed linen seams", "Serviceable for decades in our studio"],
    },
    outcomeChecklist: {
      eyebrow: "ATELIER PROMISE",
      heading: "Hallmarks of Edition IV",
      doneText: "Inspected & stamped in studio.",
      items: ["Single-origin European & Japanese mills", "Solid unlacquered cast brass hardware", "Numbered provenance card inside", "Lifetime seam & stitch care"],
    },
    agenda: [
      { slot: "LOT 01", title: "Timber & Hide Selection", detail: "Only the center cut of each drum-dyed hide enters cutting." },
      { slot: "LOT 02", title: "Hand Skiving & Joinery", detail: "Edges are bevelled, dyed with beeswax, and slicked by hand." },
      { slot: "LOT 03", title: "Saddle Stitch Assembly", detail: "Two-needle linen stitching that never unravels even if nicked." },
      { slot: "LOT 04", title: "Blind-Debossed Numbering", detail: "Each piece receives its edition stamp before wrapping." },
    ],
    flowNodes: [
      { id: "efn1", step: "01", title: "Origin Mill", detail: "Botanical hides & unbleached weaves sourced direct.", tag: "PROVENANCE" },
      { id: "efn2", step: "02", title: "Studio Bench", detail: "Cut, bevelled, and saddle-stitched under one roof.", tag: "CRAFT" },
      { id: "efn3", step: "03", title: "Private Dispatch", detail: "Wrapped in archival cotton with signed edition card.", tag: "EDITION" },
    ],
    orbitItems: [
      { id: "eo1", label: "01 · EDITION", title: "No. 01 Field Folio", detail: "Structured vegetable-tanned folio sized for journals and tablets." },
      { id: "eo2", label: "02 · EDITION", title: "No. 02 Bridle Tote", detail: "Architectural carryall with solid cast-brass rivets and linen lining." },
      { id: "eo3", label: "03 · EDITION", title: "No. 03 Brass Tray", detail: "Turned solid brass catchall finished with raw beeswax." },
      { id: "eo4", label: "04 · CARE", title: "Botanical Wax Balm", detail: "Small-batch blend formulated to nourish natural grain gently." },
    ],
    deckCards: [
      { id: "emc1", tag: "EDITION IV · PIECE 01", title: "Botanical Bridle Folio", summary: "Full-grain oak-bark tanned leather paired with unbleached linen pocket." },
      { id: "emc2", tag: "EDITION IV · PIECE 02", title: "Architectural Carryall", summary: "Clean gusset geometry cut from a single continuous hide panel." },
      { id: "emc3", tag: "EDITION IV · PIECE 03", title: "Lifetime Studio Care", summary: "Send pieces back anytime for edge burnishing and hardware service." },
    ],
    form: {
      badge: "PRIVATE CATALOGUE",
      title: "Request private lookbook",
      subtitle: "Reserve a piece from Edition IV or arrange a private viewing with our atelier.",
      submitLabel: "Reserve Viewing",
      trustNote: "Numbered runs · Ships worldwide from studio",
      emailPlaceholder: "collector@domain.com",
      callLabel: "Atelier Concierge",
      callNumber: "+44 20 7946 0921",
      ctaHref: "#offer",
    },
    faqs: [
      { q: "How limited is each numbered release?", a: "Each seasonal lot is capped at 120 numbered pieces to preserve inspection rigor." },
      { q: "How does patina develop over time?", a: "Unsealed botanical hides deepen cleanly with sunlight and hand oils rather than peeling." },
      { q: "Do you accept bespoke monogramming?", a: "Yes — subtle blind debossing up to three initials is included on request at checkout." },
    ],
  },
};

export function getArchetypeWidgetBundle(archetype?: Archetype | null): ArchetypeWidgetBundle {
  if (!archetype) return NEUTRAL_WIDGET_DEFAULTS;
  return BUNDLES[archetype] ?? NEUTRAL_WIDGET_DEFAULTS;
}
