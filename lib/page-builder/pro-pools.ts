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
        title: "{{brand}} | Free Private Gold Trading Room",
        description: "Daily XAU/USD bias, key levels and live trade sessions with {{partnerName}}. Free to join."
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
      id: "pro_nav_room",
      niches: ["trading"],
      content: {
        ctaLabel: "Join Free",
        links: {
          features: "The Edge",
          steps: "How It Works",
          mentor: "Your Host",
          offer: "The Room",
          testimonials: "Voices",
          faq: "FAQ"
        }
      },
    },
    {
      id: "pro_nav_room_alt",
      niches: ["trading"],
      content: {
        ctaLabel: "Join The Room",
        links: {
          features: "The Edge",
          steps: "The Manifesto",
          mentor: "Your Host",
          offer: "Why Join",
          testimonials: "Voices",
          faq: "Questions"
        }
      },
    },
    {
      id: "pro_nav_clean",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
        badge: "Private Trading Community · Free",
        headline: "Trade Gold With A Sharper Edge",
        subheadline: "One private Telegram room for XAU/USD: a daily bias, the key levels and live trade sessions, with the reasoning behind every call.",
        mobileCta: "Join The Room Free",
        highlights: [
          {
            icon: "chart",
            title: "Daily Bias & Levels",
            body: "Know the day's lean before the session opens"
          },
          {
            icon: "video",
            title: "Live Trade Sessions",
            body: "Watch trades planned and managed in real time"
          },
          {
            icon: "message",
            title: "24/7 Trader Desk",
            body: "Ask your question whenever it comes up"
          },
          {
            icon: "target",
            title: "Daily VIP Trades",
            body: "Entry, target and stop-loss shared together"
          }
        ]
      },
    },
    {
      id: "pro_hero_trading_read",
      niches: ["trading"],
      content: {
        badge: "Hosted by {{partnerName}} · Free To Join",
        headline: "Read Gold Before It Moves",
        subheadline: "Join {{partnerName}}'s private room for a daily gold plan: direction, key levels and live sessions, explained step by step.",
        mobileCta: "Get Free Access",
        highlights: [
          {
            icon: "trend",
            title: "Market Bias",
            body: "Bullish, bearish or sideways, with the why"
          },
          {
            icon: "calendar",
            title: "Major Event News",
            body: "Only the releases that move gold"
          },
          {
            icon: "candles",
            title: "Daily Analysis",
            body: "Structure and scenarios for the session ahead"
          },
          {
            icon: "users",
            title: "Weekend Live Talks",
            body: "Saturday and Sunday review and Q&A"
          }
        ]
      },
    },
    {
      id: "pro_hero_trading_plan",
      niches: ["trading"],
      content: {
        badge: "One Room · One Market",
        headline: "One Market. A Plan Every Day.",
        subheadline: "Stop guessing on gold. Get the day's bias, mapped levels and live sessions in one Telegram room.",
        mobileCta: "Claim Your Free Place",
        highlights: [
          {
            icon: "target",
            title: "Planned Setups",
            body: "Each one arrives with its invalidation level"
          },
          {
            icon: "zap",
            title: "6+ Business Exposure",
            body: "Practical insight beyond the charts"
          },
          {
            icon: "video",
            title: "Live Desk",
            body: "Sessions while the market is still moving"
          },
          {
            icon: "shield",
            title: "No Hype",
            body: "No profit promises, only the plan and the reason"
          }
        ]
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
        eyebrow: "THE EDGE",
        title: "What You Get Inside The Room",
        subtitle: "Delivered on a daily rhythm, free for every member.",
        items: [
          {
            icon: "candles",
            title: "Daily Market Analysis",
            visual: "area",
            body: "The day's setup laid out clearly, before the session opens."
          },
          {
            icon: "trend",
            title: "Market Bias",
            visual: "risk",
            body: "One daily view, bullish, bearish or sideways, with the reasoning written out."
          },
          {
            icon: "chart",
            title: "Daily VIP Trades",
            visual: "candles",
            body: "Planned setups with entry, target and stop-loss, and why each one exists."
          },
          {
            icon: "video",
            title: "Daily Live Trade Sessions",
            visual: "discipline",
            body: "Watch trades get planned and managed in real time."
          }
        ]
      },
    },
    {
      id: "pro_feat_trading_desk",
      niches: ["trading"],
      content: {
        eyebrow: "INSIDE THE ROOM",
        title: "A Structured Trading Day",
        subtitle: "Everything you need around one market, in one place.",
        items: [
          {
            icon: "candles",
            title: "Morning Analysis",
            visual: "area",
            body: "Start knowing what gold did, and what it may test next."
          },
          {
            icon: "shield",
            title: "Daily Major Event News",
            visual: "risk",
            body: "The data and central bank moments to respect, flagged in advance."
          },
          {
            icon: "chart",
            title: "VIP Trade Plans",
            visual: "candles",
            body: "Entry, target and stop-loss shared together, never a bare signal."
          },
          {
            icon: "brain",
            title: "Sat and Sun Live Talks",
            visual: "discipline",
            body: "Strategy, mindset and your questions, taken live."
          }
        ]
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
      id: "pro_steps_room",
      niches: ["trading"],
      content: {
        eyebrow: "HOW IT WORKS",
        title: "From This Page To The Room",
        subtitle: "Three short steps, no payment at any of them.",
        items: [
          {
            title: "Fill The Short Form",
            body: "Tell us where to reach you. It takes under a minute."
          },
          {
            title: "Join The Telegram Room",
            body: "Your join link appears as soon as the form is saved."
          },
          {
            title: "Follow The Daily Plan",
            body: "Read the bias and levels, then sit in on the live sessions."
          }
        ]
      },
    },
    {
      id: "pro_steps_manifesto",
      niches: ["trading"],
      content: {
        eyebrow: "THE MANIFESTO",
        title: "How We Work Differently",
        subtitle: "No profit promises and no hype. Daily structure, and a room that shows up.",
        items: [
          {
            title: "Preparation Comes First",
            body: "Bias and key zones are set before the session, so decisions are made calmly."
          },
          {
            title: "One Market, Full Attention",
            body: "Gold has its own rhythm. Learning one well beats half learning many."
          },
          {
            title: "Routine Adds Up",
            body: "Daily sessions, weekend reviews and a desk that replies."
          }
        ]
      },
    },
    {
      id: "pro_steps_standard",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_mentor_room",
      niches: ["trading"],
      content: {
        role: "Room Host",
        badge: "Private Room",
        title: "Your Host, {{partnerName}}",
        body: "{{partnerName}} runs a room built around one market: a written plan each day, live sessions, and the reason behind every call.",
        ctaLabel: "Join The Room Free"
      },
    },
    {
      id: "pro_mentor_desk",
      niches: ["trading"],
      content: {
        role: "Desk Lead",
        badge: "Live Sessions",
        title: "Meet {{partnerName}}",
        body: "No scattered tips. {{partnerName}} sets the levels before the session, talks through them live and reviews them with the room afterwards.",
        ctaLabel: "Get Free Access"
      },
    },
    {
      id: "pro_mentor_general",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_stats_room",
      niches: ["trading"],
      content: {
        items: [
          {
            text: "Daily",
            label: "Bias and key levels"
          },
          {
            text: "Live",
            label: "Trade sessions"
          },
          {
            text: "24/7",
            label: "Trader desk"
          },
          {
            text: "Free",
            label: "To join"
          }
        ]
      },
    },
    {
      id: "pro_stats_room_alt",
      niches: ["trading"],
      content: {
        items: [
          {
            text: "XAU/USD",
            label: "And MCX gold"
          },
          {
            text: "Daily",
            label: "Market analysis"
          },
          {
            text: "Sat–Sun",
            label: "Live talks"
          },
          {
            text: "Free",
            label: "Membership"
          }
        ]
      },
    },
    {
      id: "pro_stats_structure",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_test_room",
      niches: ["trading"],
      content: {
        eyebrow: "VOICES",
        title: "The Room Speaks For Itself",
        subtitle: "Notes from members building a calmer trading routine with {{partnerName}}."
      },
    },
    {
      id: "pro_test_words",
      niches: ["trading"],
      content: {
        eyebrow: "MEMBER NOTES",
        title: "In Their Own Words",
        subtitle: "What members say about trading with a plan."
      },
    },
    {
      id: "pro_test_clean",
      niches: ["coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "PARTICIPANT NOTES",
        title: "Reflections From Past Attendees",
        subtitle: "Shared directly by learners who attended prior workshops with {{partnerName}}.",
      },
    },
    {
      id: "pro_test_cohort",
      niches: ["coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "LEARNER FEEDBACK",
        title: "What Previous Attendees Took Away",
        subtitle: "Unedited comments from learners who joined {{partnerName}}'s earlier sessions.",
      },
    },
  ],
  offer: [
    {
      id: "pro_offer_room",
      niches: ["trading"],
      content: {
        eyebrow: "THE ROOM",
        title: "One Room. Full Focus.",
        subtitle: "XAU/USD and MCX gold, studied properly. Seats are limited per room so quality stays high.",
        priceLabel: "Free",
        priceNote: "No card needed",
        items: [
          "Levels for the London and New York sessions",
          "MCX gold mapped to Indian market hours",
          "Dollar index and interest rate links, made simple",
          "24/7 support and 6+ business exposure"
        ],
        ctaLabel: "Join The Room Free"
      },
    },
    {
      id: "pro_offer_focus",
      niches: ["trading"],
      content: {
        eyebrow: "MEMBERSHIP",
        title: "Just Gold. Done Properly.",
        subtitle: "One market, one routine, and a plan for each trading day.",
        priceLabel: "Free",
        priceNote: "Join with the short form",
        items: [
          "Daily bias and key zones",
          "Daily live trade sessions",
          "Saturday and Sunday live talks",
          "Major event news, explained plainly"
        ],
        ctaLabel: "Get Free Access"
      },
    },
    {
      id: "pro_offer_pass",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_faq_room",
      niches: ["trading"],
      content: {
        eyebrow: "QUESTIONS",
        title: "Before You Join",
        subtitle: "Straight answers about the room.",
        items: [
          {
            q: "Is the room really free?",
            a: "Yes. Joining costs nothing and no card is needed."
          },
          {
            q: "Which market does the room cover?",
            a: "Gold: XAU/USD and MCX gold, with the dollar index and rates read alongside."
          },
          {
            q: "Where does it happen?",
            a: "In a private Telegram room. The link appears after you fill the form."
          },
          {
            q: "Are profits guaranteed?",
            a: "No. Nobody can promise that. You get analysis and reasoning; trading carries risk and the decisions are yours."
          }
        ]
      },
    },
    {
      id: "pro_faq_general",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_cta_room",
      niches: ["trading"],
      content: {
        eyebrow: "READY WHEN YOU ARE",
        title: "Start Today. It Is Free.",
        body: "Fill the short form and step into {{partnerName}}'s room for the next daily bias.",
        button: "Join The Room Free"
      },
    },
    {
      id: "pro_cta_plan",
      niches: ["trading"],
      content: {
        eyebrow: "SMALL ROOMS",
        title: "Trade Tomorrow With A Plan",
        body: "Seats are limited per room. When one fills, new members wait for the next window.",
        button: "Claim Your Free Place"
      },
    },
    {
      id: "pro_cta_general",
      niches: ["coding", "exams", "design", "creator", "general"],
      content: {
        eyebrow: "NEXT LIVE COHORT",
        title: "Reserve Your Free Pass Today",
        body: "Lock in your seat for the upcoming live session with {{partnerName}} and walk away with a clearer repeatable framework.",
        button: "Reserve Free Pass",
      },
    },
    {
      id: "pro_cta_clarity",
      niches: ["coding", "exams", "design", "creator", "general"],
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
      id: "pro_footer_room",
      niches: ["trading"],
      content: {
        tagline: "{{brand}} · Trade with a plan. Manage your risk."
      },
    },
    {
      id: "pro_footer_general",
      niches: ["coding", "exams", "design", "creator", "general"],
      content: {
        tagline: "Educational workshop hosted by {{partnerName}} · Learn with clarity and structure.",
      },
    },
    {
      id: "pro_footer_minimal",
      niches: ["coding", "exams", "design", "creator", "general"],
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
