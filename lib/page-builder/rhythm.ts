import type { Archetype, AttentionTag, BandHeightRhythm, LayoutConfig, SectionKey } from "./types";

export interface SkeletonBeat {
  section: SectionKey;
  rhythm: BandHeightRhythm;
  role: AttentionTag;
  preferredVariants?: readonly string[];
}

export interface SkeletonTemplate {
  id: string;
  archetype: Archetype;
  beats: readonly SkeletonBeat[];
}

/**
 * 4+ curated structural rhythm templates per archetype (24 templates total).
 * Guarantees varied band pacing, concise mobile height (7-9 bands), and deliberate
 * placement of quiet/normal/moment sections instead of flat blind permutations.
 */
export const SKELETON_TEMPLATES: Record<Archetype, readonly SkeletonTemplate[]> = {
  webinar: [
    {
      id: "webinar_classic_split",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro2", "stats_pro3"] },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet", preferredVariants: ["faq_pro2", "faq_pro4"] },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "webinar_mentor_led",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "mentor", rhythm: "tall", role: "moment" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "webinar_proof_first",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "webinar_concise_funnel",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "webinar_agenda_split",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "mentor", rhythm: "tall", role: "moment" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "webinar_dossier_stack",
      archetype: "webinar",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],

  "dev-tool": [
    {
      id: "devtool_benchmark_stack",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro2", "stats_pro3"] },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "offer", rhythm: "compact", role: "normal" },
        { section: "faq", rhythm: "standard", role: "quiet", preferredVariants: ["faq_pro4", "faq_pro2"] },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "devtool_docs_editorial",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal", preferredVariants: ["features_pro4", "features_pro1"] },
        { section: "mentor", rhythm: "standard", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "devtool_quickstart_lean",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "standard", role: "normal", preferredVariants: ["steps_pro3", "steps_pro2"] },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "devtool_manifesto",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "mentor", rhythm: "tall", role: "normal" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "devtool_cli_telemetry",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "devtool_changelog_focus",
      archetype: "dev-tool",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],

  "consumer-app": [
    {
      id: "app_showcase_flow",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro2"] },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "cta", rhythm: "standard", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "app_privacy_story",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "mentor", rhythm: "tall", role: "moment" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "app_daily_cadence",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "app_minimal_launch",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "app_social_proof_lead",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "app_habit_tour",
      archetype: "consumer-app",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "mentor", rhythm: "standard", role: "moment" },
        { section: "features", rhythm: "compact", role: "normal" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],

  portfolio: [
    {
      id: "portfolio_monument",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro3", "stats_pro2"] },
        { section: "features", rhythm: "tall", role: "normal", preferredVariants: ["features_pro4", "features_pro1"] },
        { section: "mentor", rhythm: "standard", role: "moment" },
        { section: "testimonials", rhythm: "compact", role: "quiet", preferredVariants: ["testimonials_pro4", "testimonials_pro2"] },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "portfolio_case_index",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal", preferredVariants: ["features_pro4"] },
        { section: "steps", rhythm: "standard", role: "normal", preferredVariants: ["steps_pro2", "steps_pro3"] },
        { section: "offer", rhythm: "tall", role: "normal", preferredVariants: ["offer_pro4", "offer_pro2"] },
        { section: "faq", rhythm: "compact", role: "quiet", preferredVariants: ["faq_pro4"] },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "portfolio_principal_note",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "mentor", rhythm: "tall", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "cta", rhythm: "standard", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "portfolio_quiet_gallery",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "steps", rhythm: "compact", role: "normal" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "portfolio_process_ledger",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "portfolio_selected_works",
      archetype: "portfolio",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "mentor", rhythm: "standard", role: "moment" },
        { section: "offer", rhythm: "compact", role: "normal" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],

  "local-service": [
    {
      id: "local_dispatch_direct",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro2", "stats_pro3"] },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "local_trust_neighbors",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "mentor", rhythm: "standard", role: "normal" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "cta", rhythm: "compact", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "local_flatrate_clarity",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "local_crew_overview",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "standard", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "local_guarantee_first",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "faq", rhythm: "standard", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "local_inspection_flow",
      archetype: "local-service",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "steps", rhythm: "standard", role: "normal" },
        { section: "mentor", rhythm: "tall", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],

  "editorial-luxury": [
    {
      id: "luxury_edition_folio",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet", preferredVariants: ["stats_pro3", "stats_pro2"] },
        { section: "features", rhythm: "tall", role: "normal", preferredVariants: ["features_pro4", "features_pro1"] },
        { section: "mentor", rhythm: "standard", role: "moment" },
        { section: "offer", rhythm: "tall", role: "normal", preferredVariants: ["offer_pro4", "offer_pro2"] },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "luxury_provenance_longform",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "steps", rhythm: "standard", role: "normal", preferredVariants: ["steps_pro2", "steps_pro3"] },
        { section: "testimonials", rhythm: "compact", role: "quiet", preferredVariants: ["testimonials_pro4"] },
        { section: "faq", rhythm: "standard", role: "quiet", preferredVariants: ["faq_pro4", "faq_pro2"] },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "luxury_atelier_quiet",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "mentor", rhythm: "tall", role: "normal" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "offer", rhythm: "tall", role: "normal" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "luxury_collectors_drop",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "testimonials", rhythm: "standard", role: "quiet" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "steps", rhythm: "compact", role: "normal" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "luxury_archive_dispatch",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "stats", rhythm: "compact", role: "quiet" },
        { section: "steps", rhythm: "tall", role: "normal" },
        { section: "offer", rhythm: "standard", role: "normal" },
        { section: "testimonials", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "bleed", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
    {
      id: "luxury_monograph_scroll",
      archetype: "editorial-luxury",
      beats: [
        { section: "navbar", rhythm: "compact", role: "quiet" },
        { section: "hero", rhythm: "bleed", role: "moment" },
        { section: "features", rhythm: "tall", role: "normal" },
        { section: "mentor", rhythm: "standard", role: "moment" },
        { section: "faq", rhythm: "compact", role: "quiet" },
        { section: "cta", rhythm: "tall", role: "normal" },
        { section: "footer", rhythm: "compact", role: "quiet" },
      ],
    },
  ],
};

/**
 * Ensures rhythm classes vary naturally across rendered sections (no 3 identical consecutive heights).
 */
export function buildSectionRhythmMap(beats: readonly SkeletonBeat[]): Partial<Record<SectionKey, BandHeightRhythm>> {
  const out: Partial<Record<SectionKey, BandHeightRhythm>> = {};
  const recent: BandHeightRhythm[] = [];
  for (const beat of beats) {
    let r = beat.rhythm;
    if (recent.length >= 2 && recent[recent.length - 1] === r && recent[recent.length - 2] === r) {
      r = r === "standard" ? "tall" : "standard";
    }
    out[beat.section] = r;
    recent.push(r);
  }
  return out;
}

export function templateOrderForPartner(template: SkeletonTemplate, hasTestimonials: boolean): SectionKey[] {
  return template.beats
    .map((b) => b.section)
    .filter((k) => k !== "testimonials" || hasTestimonials);
}

/** Collects uniqueness keys actively used by a LayoutConfig inside rendered `sectionOrder`. */
export function collectMarqueeSections(layoutConfig: LayoutConfig, sectionOrder: readonly SectionKey[]): SectionKey[] {
  const marqueeSections: SectionKey[] = [];
  for (const k of sectionOrder) {
    const vid = layoutConfig[k];
    if (k === "topics" && vid === "topics_pro2") marqueeSections.push(k);
  }
  return marqueeSections;
}

/** Every Pro page carries at least this many sections between the navbar and the footer. */
export const MIN_SECTIONS = 10;

/** Reading order used to slot an added section into a template. */
const NARRATIVE: Partial<Record<SectionKey, number>> = {
  hero: 0, topics: 1, stats: 2, audience: 3, features: 4, outcomes: 5, compare: 6,
  agenda: 7, steps: 8, mentor: 9, testimonials: 10, offer: 11, faq: 12, cta: 13, footer: 99,
};

/** Look-alike sections that read as repetition when stacked back to back. */
const NEIGHBOUR_CLASH: readonly (readonly [SectionKey, SectionKey])[] = [
  ["steps", "agenda"],
  ["features", "outcomes"],
  ["audience", "compare"],
];

const clashes = (a?: SectionKey, b?: SectionKey) =>
  NEIGHBOUR_CLASH.some(([x, y]) => (a === x && b === y) || (a === y && b === x));

/**
 * Tops a template's order up to MIN_SECTIONS (or one more), without counting testimonials because a
 * partner may have none. Added sections keep the template's own flow and never follow a look-alike.
 */
export function expandOrder(rng: () => number, base: readonly SectionKey[]): SectionKey[] {
  const order = [...base];
  if (!order.includes("cta")) order.splice(Math.max(order.indexOf("footer"), 0) || order.length, 0, "cta");

  const target = MIN_SECTIONS + (rng() < 0.5 ? 1 : 0);
  const count = () => order.filter((k) => k !== "navbar" && k !== "footer" && k !== "testimonials").length;

  const pool: SectionKey[] = ["topics", "audience", "outcomes", "compare", "agenda", "features", "steps", "mentor", "stats", "offer", "faq"];
  const queue = pool.filter((k) => !order.includes(k)).map((k) => ({ k, r: rng() })).sort((a, b) => a.r - b.r);

  for (const { k } of queue) {
    if (count() >= target) break;
    const first = order.indexOf("hero") + 1;
    const last = order.indexOf("cta");
    let ideal = order.findIndex((s, i) => i >= first && (NARRATIVE[s] ?? 50) > (NARRATIVE[k] ?? 50));
    if (ideal < 0 || ideal > last) ideal = last;
    const slots = k === "topics" ? [first] : Array.from({ length: last - first + 1 }, (_, i) => first + i);
    slots.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal));
    const spot = slots.find((i) => !clashes(order[i - 1], k) && !clashes(k, order[i]));
    order.splice(spot ?? ideal, 0, k);
  }
  return order;
}
