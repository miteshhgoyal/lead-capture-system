import { ARCHETYPE_CONTENT_POOLS, pickArchetypeEntry } from "./archetype-pools";
import { buildExtraContent } from "./extra-pools";
import { pick, type Rng } from "./prng";
import type {
  Archetype,
  Brief,
  ContentConfig,
  NicheTag,
  SectionContentMap,
  CoreSectionKey,
  StoredContent,
} from "./types";

export interface NichePoolEntry<T> {
  id: string;
  niches: readonly NicheTag[];
  content: T;
}

type PoolMap = {
  [K in CoreSectionKey]: readonly NichePoolEntry<SectionContentMap[K]>[];
} & {
  meta: readonly NichePoolEntry<{ title: string; description: string }>[];
};

/**
 * Neutral, education-first copy pools tagged by mentor niche.
 * Zero fabricated student counts, star ratings, or urgency alerts.
 */
export const PRO_CONTENT_POOLS: PoolMap = {
  meta: [
    {
      id: "pro_meta_trading",
      niches: ["trading", "general"],
      content: {
        title: "Free Live Trading Class | {{partnerName}}",
        description: "Join {{partnerName}} for a structured, beginner-friendly walkthrough of risk sizing and chart discipline.",
      },
    },
    {
      id: "pro_meta_coding",
      niches: ["coding", "general"],
      content: {
        title: "Free Live Engineering Workshop | {{partnerName}}",
        description: "Practical systems thinking, clean architecture, and live code walkthroughs with {{partnerName}}.",
      },
    },
    {
      id: "pro_meta_exams",
      niches: ["exams", "general"],
      content: {
        title: "Free Live Study Strategy Session | {{partnerName}}",
        description: "Focused syllabus mapping, revision systems, and open Q&A led live by {{partnerName}}.",
      },
    },
    {
      id: "pro_meta_design",
      niches: ["design", "creator", "general"],
      content: {
        title: "Free Live Craft & Portfolio Class | {{partnerName}}",
        description: "Critique-driven visual hierarchy, layout fundamentals, and workflow clarity with {{partnerName}}.",
      },
    },
  ],
  navbar: [
    {
      id: "pro_nav_clean",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        ctaLabel: "Reserve Free Pass",
        links: {
          features: "Curriculum",
          steps: "Agenda",
          mentor: "Mentor",
          offer: "Included",
          testimonials: "Notes",
          faq: "FAQ",
        },
      },
    },
    {
      id: "pro_nav_direct",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        ctaLabel: "Join Free Class",
        links: {
          features: "What You'll Learn",
          steps: "How It Works",
          mentor: "About",
          offer: "Free Pass",
          testimonials: "Reviews",
          faq: "Questions",
        },
      },
    },
  ],
  hero: [
    {
      id: "pro_hero_trading",
      niches: ["trading"],
      content: {
        badge: "Free Live Session · Hosted by {{partnerName}}",
        headline: "Learn Structured Chart Reading & Risk Control Live",
        subheadline:
          "Skip noisy indicator setups. Join {{partnerName}} for a practical walkthrough of market structure, predefined stop sizing, and repeatable review habits.",
        mobileCta: "Claim Your Free Seat",
        highlights: [
          { icon: "chart", title: "Repeatable Chart Process", body: "Map key levels before every session" },
          { icon: "shield", title: "Strict Risk Framing", body: "Pre-defined sizing before any entry" },
          { icon: "candles", title: "Live Case Breakdown", body: "Real historical examples without hindsight" },
          { icon: "video", title: "Open Mentor Q&A", body: "Bring your questions directly to {{partnerName}}" },
        ],
      },
    },
    {
      id: "pro_hero_coding",
      niches: ["coding"],
      content: {
        badge: "Free Engineering Workshop · {{partnerName}}",
        headline: "Build Production Mental Models, Not Tutorial Copy-Paste",
        subheadline:
          "Walk through real debugging workflows, modular boundaries, and architecture trade-offs live with {{partnerName}}.",
        mobileCta: "Reserve Workshop Pass",
        highlights: [
          { icon: "book", title: "Architecture First", body: "Break ambiguous specs into clean modules" },
          { icon: "zap", title: "Fast Debugging Loops", body: "Isolate root causes in live codebases" },
          { icon: "target", title: "Review Checklists", body: "What senior reviewers look for in PRs" },
          { icon: "video", title: "Live Code Walkthrough", body: "Interactive Q&A with {{partnerName}}" },
        ],
      },
    },
    {
      id: "pro_hero_exams",
      niches: ["exams"],
      content: {
        badge: "Free Live Revision Session · {{partnerName}}",
        headline: "Turn Heavy Syllabi Into Calm Weekly Execution",
        subheadline:
          "Stop re-reading textbooks passively. Learn how {{partnerName}} structures spaced recall, mock paper diagnostics, and high-yield weekly blocks.",
        mobileCta: "Save My Free Seat",
        highlights: [
          { icon: "calendar", title: "Weekly Block System", body: "Balance theory, drills, and rest cleanly" },
          { icon: "target", title: "Mock Post-Mortems", body: "Diagnose repeated conceptual slips fast" },
          { icon: "book", title: "Active Recall Notes", body: "Short frameworks you remember under time" },
          { icon: "message", title: "Live Q&A Guidance", body: "Ask {{partnerName}} about your study bottleneck" },
        ],
      },
    },
    {
      id: "pro_hero_design",
      niches: ["design"],
      content: {
        badge: "Free Design Critique & Class · {{partnerName}}",
        headline: "Craft Interfaces That Feel Clear From First Glance",
        subheadline:
          "Join {{partnerName}} for a live breakdown of type hierarchy, pacing, contrast balance, and how portfolios stand out with restraint.",
        mobileCta: "Reserve Free Pass",
        highlights: [
          { icon: "target", title: "Hierarchy & Scale", body: "Guide visual attention without clutter" },
          { icon: "book", title: "Critique Checklist", body: "Spot alignment and spacing drift quickly" },
          { icon: "zap", title: "Real Case Walkthrough", body: "Live before-and-after layout teardown" },
          { icon: "video", title: "Open Portfolio Q&A", body: "Live feedback principles with {{partnerName}}" },
        ],
      },
    },
    {
      id: "pro_hero_creator",
      niches: ["creator", "general"],
      content: {
        badge: "Free Live Masterclass · {{partnerName}}",
        headline: "Master A Clear, Repeatable Workflow Live",
        subheadline:
          "Practical frameworks explained without hype. Join {{partnerName}} in a focused live session with workbook notes and open Q&A.",
        mobileCta: "Reserve Free Seat",
        highlights: [
          { icon: "compass" in {} ? "target" : "target", title: "Clear Core Principles", body: "Step-by-step structure you can apply right away" },
          { icon: "book", title: "Session Workbook", body: "Concise checklists and templates included free" },
          { icon: "clock", title: "Focused Curriculum", body: "Built around what moves the needle most" },
          { icon: "video", title: "Interactive Q&A", body: "Direct questions answered by {{partnerName}}" },
        ],
      },
    },
  ],
  features: [
    {
      id: "pro_feat_trading",
      niches: ["trading", "general"],
      content: {
        eyebrow: "CURRICULUM",
        title: "What We Cover Step By Step",
        subtitle: "Four focused pillars built around clarity, position sizing, and structured review.",
        items: [
          { icon: "candles", title: "Multi-Timeframe Context", visual: "area", body: "Read higher-timeframe structure first so lower-timeframe noise stays filtered." },
          { icon: "shield", title: "Fixed-Risk Sizing", visual: "risk", body: "Calculate exact position limits prior to clicking any order button." },
          { icon: "chart", title: "Invalidation Clarity", visual: "candles", body: "Define the exact price level where your hypothesis ends cleanly." },
          { icon: "brain", title: "Post-Session Journaling", visual: "discipline", body: "Review rule adherence objectively instead of guessing after closes." },
        ],
      },
    },
    {
      id: "pro_feat_coding",
      niches: ["coding"],
      content: {
        eyebrow: "WORKSHOP MODULES",
        title: "Core Engineering Concepts",
        subtitle: "Focused concepts practiced live with maintainable, framework-agnostic examples.",
        items: [
          { icon: "book", title: "Boundary Design", visual: "area", body: "Separate pure business rules from I/O, network calls, and UI state." },
          { icon: "shield", title: "Failure Modes First", visual: "risk", body: "Design idempotent handlers, explicit schemas, and safe fallbacks." },
          { icon: "zap", title: "Latency Budgets", visual: "candles", body: "Keep initial client bundles lean and defer non-critical interactivity." },
          { icon: "target", title: "Readable Tests", visual: "discipline", body: "Verify behavior contracts rather than brittle internal implementation details." },
        ],
      },
    },
    {
      id: "pro_feat_general",
      niches: ["exams", "design", "creator", "general"],
      content: {
        eyebrow: "INSIDE THE CLASS",
        title: "Four Focused Modules",
        subtitle: "Every module pairs a concise framework with guided examples and Q&A.",
        items: [
          { icon: "target", title: "Diagnostic Baseline", visual: "area", body: "Identify where learners commonly waste effort in the first 30 days." },
          { icon: "book", title: "Weekly Practice Loop", visual: "risk", body: "Replace scattered reading with small, verifiable daily milestones." },
          { icon: "zap", title: "Guided Breakdown", visual: "candles", body: "Watch {{partnerName}} work through real examples from scratch." },
          { icon: "brain", title: "Self-Audit Rubric", visual: "discipline", body: "Evaluate your own work calmly using a repeatable checklist." },
        ],
      },
    },
  ],
  steps: [
    {
      id: "pro_steps_standard",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "HOW THE PASS WORKS",
        title: "From Registration To Live Q&A",
        subtitle: "Three simple steps to confirm your pass and prepare for the walkthrough.",
        items: [
          { title: "Reserve Your Free Pass", body: "Register in under a minute using the seat pass form on this page." },
          { title: "Receive Session Link & Notes", body: "Get your private join instructions and pre-class checklist ahead of kickoff." },
          { title: "Attend Live & Ask Questions", body: "Join {{partnerName}} live, follow along with the workbook, and ask Q&A." },
        ],
      },
    },
    {
      id: "pro_steps_agenda",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "SESSION FLOW",
        title: "Three Stages Inside The Live Workshop",
        subtitle: "Built around clarity, guided walkthroughs, and direct interaction.",
        items: [
          { title: "Confirm Your Seat", body: "Enter your name and WhatsApp contact to receive your session pass." },
          { title: "Walk Through Real Cases", body: "Follow along as {{partnerName}} breaks core principles down live." },
          { title: "Ask Live & Keep Notes", body: "Stay for open Q&A and download the session framework checklist." },
        ],
      },
    },
  ],
  mentor: [
    {
      id: "pro_mentor_general",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        role: "Session Host",
        badge: "Live Mentor",
        title: "Learn Directly From {{partnerName}}",
        body: "{{partnerName}} breaks complex workflows down into clear rules, honest examples, and practical checklists you can verify yourself without guesswork.",
        ctaLabel: "Reserve Your Free Pass",
      },
    },
    {
      id: "pro_mentor_practical",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        role: "Workshop Instructor",
        badge: "Practical Teaching",
        title: "Meet {{partnerName}}",
        body: "No fluff or borrowed scripts — {{partnerName}} walks through every step openly so you understand why each decision works.",
        ctaLabel: "Join Live Session",
      },
    },
  ],
  stats: [
    {
      id: "pro_stats_structure",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        items: [
          { text: "4 Modules", label: "Core live curriculum" },
          { text: "Live Q&A", label: "Direct answers in session" },
          { text: "₹0", label: "Workshop access fee" },
          { text: "Checklist", label: "Structured workbook notes" },
        ],
      },
    },
    {
      id: "pro_stats_format",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        items: [
          { text: "90 Min", label: "Focused live walkthrough" },
          { text: "Step-by-Step", label: "Zero rushed slides" },
          { text: "1 Workbook", label: "Practical review template" },
          { text: "Free", label: "Pass & live seat included" },
        ],
      },
    },
  ],
  testimonials: [
    {
      id: "pro_test_clean",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "PARTICIPANT NOTES",
        title: "Reflections From Past Attendees",
        subtitle: "Shared directly by learners who attended prior workshops with {{partnerName}}.",
      },
    },
    {
      id: "pro_test_cohort",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "LEARNER FEEDBACK",
        title: "What Previous Attendees Took Away",
        subtitle: "Unedited comments from learners who joined {{partnerName}}'s earlier sessions.",
      },
    },
  ],
  offer: [
    {
      id: "pro_offer_pass",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "FREE WORKSHOP PASS",
        title: "Everything Included At Zero Cost",
        subtitle: "No hidden paywall to attend the live session and download the framework checklist.",
        priceLabel: "Free Live Pass",
        priceNote: "Full live walkthrough + workbook included",
        items: [
          "Live interactive curriculum session with {{partnerName}}",
          "Downloadable framework & self-review checklist",
          "Real worked case studies explained step by step",
          "Dedicated live Q&A segment at the end of class",
        ],
        ctaLabel: "Claim My Free Pass",
      },
    },
    {
      id: "pro_offer_kit",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "SESSION SEAT & NOTES",
        title: "Attend Live And Leave With Clear Notes",
        subtitle: "One free pass unlocks the live class link, structured notes, and open Q&A.",
        priceLabel: "₹0 · Open Access",
        priceNote: "Register once to receive joining details",
        items: [
          "Structured 4-part live walkthrough with {{partnerName}}",
          "Side-by-side practical breakdowns without fluff",
          "Pre-session preparation & review template",
          "Live Q&A before the session closes",
        ],
        ctaLabel: "Reserve My Free Seat",
      },
    },
  ],
  faq: [
    {
      id: "pro_faq_general",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "QUESTIONS",
        title: "Frequently Asked Questions",
        subtitle: "Clear answers before you reserve your free seat.",
        items: [
          { q: "Is this live workshop genuinely free to attend?", a: "Yes. Reserving a pass gives you full access to the live curriculum walkthrough, Q&A segment, and workbook checklist at zero cost." },
          { q: "Do I need prior experience before joining?", a: "No. {{partnerName}} structures the first module so fundamentals are grounded clearly before covering deeper case examples." },
          { q: "How will I receive the join link?", a: "Your pass details and session link are shared right after you complete registration on this page." },
          { q: "Will there be time for questions during the session?", a: "Yes — the closing block of the session is dedicated to answering attendee questions live." },
        ],
      },
    },
    {
      id: "pro_faq_details",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "GOOD TO KNOW",
        title: "Before You Register",
        subtitle: "Quick facts about schedule, format, and prerequisites.",
        items: [
          { q: "How long does the live workshop run?", a: "Plan roughly 90 minutes, including worked examples and the closing live Q&A session." },
          { q: "Will workbook checklists be shared?", a: "Yes — every registered attendee receives the session notes and checklist after registering." },
          { q: "Is this pre-recorded or actually live?", a: "It is hosted live by {{partnerName}} so examples and audience questions are addressed in real time." },
          { q: "Can complete beginners follow along cleanly?", a: "Yes — terminology and step order are introduced cleanly in module one before applied walk-throughs." },
        ],
      },
    },
  ],
  cta: [
    {
      id: "pro_cta_general",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "NEXT LIVE COHORT",
        title: "Reserve Your Free Pass Today",
        body: "Lock in your seat for the upcoming live session with {{partnerName}} and walk away with a clearer repeatable framework.",
        button: "Reserve Free Pass",
      },
    },
    {
      id: "pro_cta_clarity",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "FREE LIVE WALKTHROUGH",
        title: "Learn The Framework Live With {{partnerName}}",
        body: "Claim your free seat now to get the session link, prep notes, and live Q&A access.",
        button: "Claim Free Seat",
      },
    },
  ],
  footer: [
    {
      id: "pro_footer_general",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        tagline: "Educational workshop hosted by {{partnerName}} · Learn with clarity and structure.",
      },
    },
    {
      id: "pro_footer_minimal",
      niches: ["trading", "coding", "exams", "design", "creator", "general"],
      content: {
        tagline: "{{brand}} · Live educational walkthroughs & structured practice.",
      },
    },
  ],
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Builds cohesive Pro copy scoped by `archetype` ("webinar" uses curated niche pools;
 * other archetypes draw from dedicated non-webinar pools with zero cross-domain leakage).
 * Optional `brief` fields cleanly override tagline, offer, CTA label, and proof.
 */
export function buildProContent(
  rng: Rng,
  niche: NicheTag = "general",
  archetype: Archetype = "webinar",
  brief?: Partial<Brief>
): ContentConfig {
  const out: Record<string, unknown> = {};

  if (archetype === "webinar") {
    for (const key of [...Object.keys(PRO_CONTENT_POOLS)] as (CoreSectionKey | "meta")[]) {
      const all = PRO_CONTENT_POOLS[key] as readonly NichePoolEntry<unknown>[];
      const matching = all.filter((entry) => entry.niches.includes(niche));
      const pool = matching.length > 0 ? matching : all;
      const chosen = pick(rng, pool);
      out[key] = { id: chosen.id, ...(clone(chosen.content) as object) } as StoredContent<unknown>;
    }
  } else {
    for (const key of [...Object.keys(ARCHETYPE_CONTENT_POOLS)] as (CoreSectionKey | "meta")[]) {
      const chosen = pickArchetypeEntry(ARCHETYPE_CONTENT_POOLS[key] as readonly any[], archetype, (arr) =>
        pick(rng, arr)
      );
      out[key] = { id: chosen.id, ...(clone(chosen.content) as object) } as StoredContent<unknown>;
    }
  }

  Object.assign(out, buildExtraContent(archetype, niche));

  const content = out as unknown as ContentConfig;

  if (brief?.tagline) {
    content.hero.headline = brief.tagline;
  }
  if (brief?.offer) {
    content.hero.subheadline = brief.offer;
    content.offer.subtitle = brief.offer;
  }
  if (brief?.primaryCta) {
    content.navbar.ctaLabel = brief.primaryCta;
    content.hero.mobileCta = brief.primaryCta;
    content.offer.ctaLabel = brief.primaryCta;
    content.cta.button = brief.primaryCta;
  }
  if (brief?.proof && brief.proof.length > 0) {
    content.hero.badge = brief.proof[0];
  }

  return content;
}
