import type { Backdrop, MoodTag, NicheTag, SectionKey } from "./types";

export type CostTier = "css" | "light-js" | "heavy";
export type MobileBehavior = "full" | "reduced" | "static-fallback";
export type AttentionLevel = "quiet" | "accent" | "heroic";
export type RegistrySlot =
  | "hero-bg"
  | "hero-headline"
  | "hero-visual"
  | "features"
  | "steps"
  | "mentor"
  | "stats"
  | "proof"
  | "offer"
  | "faq"
  | "cta"
  | "footer"
  | "navbar"
  | "ambient";

export interface RegistryEntry {
  id: string;
  name: string;
  slot: RegistrySlot;
  section?: SectionKey;
  moods: readonly MoodTag[];
  niches: readonly NicheTag[];
  costTier: CostTier;
  aboveFoldSafe: boolean;
  mobileBehavior: MobileBehavior;
  attentionLevel: AttentionLevel;
  inspiredBy: string;
  conflicts: readonly string[];
}

export const PRO_REGISTRY: readonly RegistryEntry[] = [
  // ── Hero Backgrounds (Backdrops) ───────────────────────────────────────────
  {
    id: "backdrop_graph-paper",
    name: "Interactive Graph Paper",
    slot: "hero-bg",
    moods: ["technical", "playful", "editorial"],
    niches: ["coding", "trading", "exams", "design", "general"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "static-fallback",
    attentionLevel: "quiet",
    inspiredBy: "CursorGrid (adapted to CSS radial spotlight + static grid)",
    conflicts: ["backdrop_aurora", "backdrop_blueprint"],
  },
  {
    id: "backdrop_ruled-paper",
    name: "Editorial Ruled Paper",
    slot: "hero-bg",
    moods: ["editorial", "warm"],
    niches: ["general", "exams", "design", "creator"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Original notebook rules CSS pattern",
    conflicts: ["backdrop_blueprint", "backdrop_graph-paper"],
  },
  {
    id: "backdrop_blueprint",
    name: "Technical Blueprint",
    slot: "hero-bg",
    moods: ["technical", "minimal"],
    niches: ["coding", "trading", "exams"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "CursorGrid + TechText (CSS crosshair blueprint)",
    conflicts: ["backdrop_aurora", "backdrop_ruled-paper"],
  },
  {
    id: "backdrop_topographic",
    name: "Topographic Contours",
    slot: "hero-bg",
    moods: ["cinematic", "warm", "editorial"],
    niches: ["creator", "trading", "design", "general"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Original SVG contour background",
    conflicts: ["backdrop_grid"],
  },
  {
    id: "backdrop_dot-matrix",
    name: "Dot Matrix Reveal",
    slot: "hero-bg",
    moods: ["warm", "playful", "minimal", "bold"],
    niches: ["creator", "coding", "design", "general", "exams"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "static-fallback",
    attentionLevel: "quiet",
    inspiredBy: "CursorGrid (dotted grid with desktop pointer highlight)",
    conflicts: ["backdrop_blueprint"],
  },

  // ── Hero Headlines ─────────────────────────────────────────────────────────
  {
    id: "headline_none",
    name: "Clean Plain Headline",
    slot: "hero-headline",
    moods: ["minimal", "editorial", "warm"],
    niches: ["trading", "coding", "exams", "design", "creator", "general"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Restraint baseline",
    conflicts: ["headline_rotating", "headline_proximity", "headline_blueprint", "headline_seal", "headline_editorial"],
  },
  {
    id: "headline_rotating",
    name: "Rotating Outcome Word",
    slot: "hero-headline",
    moods: ["bold", "playful", "technical", "cinematic"],
    niches: ["trading", "coding", "exams", "creator", "general"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "reduced",
    attentionLevel: "heroic",
    inspiredBy: "RotatingText (CSS transitions + sr-only full headline, no motion/react)",
    conflicts: ["headline_proximity", "headline_blueprint", "headline_editorial", "headline_none"],
  },
  {
    id: "headline_proximity",
    name: "Proximity Weight Headline",
    slot: "hero-headline",
    moods: ["playful", "cinematic", "technical"],
    niches: ["design", "coding", "creator", "trading"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "static-fallback",
    attentionLevel: "accent",
    inspiredBy: "VariableProximity (pointer-fine only, parked rAF, static on mobile)",
    conflicts: ["headline_rotating", "headline_blueprint", "headline_editorial", "headline_none"],
  },
  {
    id: "headline_blueprint",
    name: "Blueprint Baseline Frame",
    slot: "hero-headline",
    moods: ["technical", "editorial"],
    niches: ["coding", "design", "trading", "exams"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "accent",
    inspiredBy: "TechText (CSS baseline/cap-height frame around real DOM h1)",
    conflicts: ["headline_rotating", "headline_proximity", "headline_editorial", "headline_none"],
  },
  {
    id: "headline_seal",
    name: "Rotating Class Seal",
    slot: "hero-headline",
    moods: ["editorial", "warm", "bold", "playful"],
    niches: ["creator", "exams", "general", "design"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "reduced",
    attentionLevel: "accent",
    inspiredBy: "CircularText (pure CSS spin + SVG circular path)",
    conflicts: ["headline_rotating", "headline_proximity", "headline_blueprint", "headline_none"],
  },
  {
    id: "headline_editorial",
    name: "Editorial Serif Contrast",
    slot: "hero-headline",
    moods: ["editorial", "warm", "minimal"],
    niches: ["general", "design", "creator", "exams"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Original typographic pairing without kinetic gimmicks",
    conflicts: ["headline_rotating", "headline_proximity", "headline_blueprint", "headline_none"],
  },

  // ── Hero Visuals & Interactive Showcases ───────────────────────────────────
  {
    id: "visual_module-deck",
    name: "Module Preview Deck",
    slot: "hero-visual",
    moods: ["playful", "bold", "technical", "warm"],
    niches: ["trading", "coding", "exams", "design", "creator", "general"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "reduced",
    attentionLevel: "heroic",
    inspiredBy: "CardSwap (slot-index z-order + pointer-capture drag, SVG curriculum cards)",
    conflicts: ["visual_orbit-ring", "visual_ascii-monogram"],
  },
  {
    id: "visual_orbit-ring",
    name: "Outcome Orbit Ring",
    slot: "hero-visual",
    moods: ["cinematic", "playful", "bold"],
    niches: ["creator", "design", "trading", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "static-fallback",
    attentionLevel: "heroic",
    inspiredBy: "Carousel (non-modulo turn angle + depth scaling, parked off-screen)",
    conflicts: ["visual_module-deck", "visual_ascii-monogram"],
  },
  {
    id: "visual_scroll-expand",
    name: "Scroll-Expand Intro Frame",
    slot: "hero-visual",
    moods: ["cinematic", "editorial", "warm"],
    niches: ["creator", "design", "trading", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "static-fallback",
    attentionLevel: "heroic",
    inspiredBy: "ScrollExpand (scroll-linked clip-path inset, poster-only on mobile)",
    conflicts: ["visual_orbit-ring"],
  },
  {
    id: "visual_ticket-pass",
    name: "Workshop Ticket Pass",
    slot: "hero-visual",
    moods: ["editorial", "warm", "minimal", "bold"],
    niches: ["trading", "exams", "creator", "general"],
    costTier: "css",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Perforated live class pass (CSS/SVG)",
    conflicts: [],
  },
  {
    id: "visual_ascii-monogram",
    name: "ASCII Monogram Accent (Desktop)",
    slot: "hero-visual",
    moods: ["technical", "cinematic"],
    niches: ["coding", "trading"],
    costTier: "heavy",
    aboveFoldSafe: false,
    mobileBehavior: "static-fallback",
    attentionLevel: "heroic",
    inspiredBy: "ASCIIText (lazy WebGL2 desktop pointer-fine island, decorative only)",
    conflicts: ["visual_module-deck", "visual_orbit-ring", "headline_rotating"],
  },

  // ── Proof & Trust Widgets ──────────────────────────────────────────────────
  {
    id: "proof_reactions",
    name: "Testimonial Emoji Reactions",
    slot: "proof",
    moods: ["playful", "warm", "bold"],
    niches: ["creator", "exams", "general", "design"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "EmojiReactions (zero fake counts; interactive toggle feedback only)",
    conflicts: [],
  },
  {
    id: "proof_helpful",
    name: "Helpful Burst Toggle",
    slot: "proof",
    moods: ["editorial", "minimal", "warm", "technical"],
    niches: ["trading", "coding", "exams", "design", "creator", "general"],
    costTier: "css",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Like (CSS bloom ring micro-burst, no fake counts)",
    conflicts: [],
  },
  {
    id: "proof_deliverables-stack",
    name: "What You Get Stack",
    slot: "offer",
    moods: ["editorial", "warm", "bold", "minimal"],
    niches: ["trading", "coding", "exams", "creator", "general"],
    costTier: "css",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "accent",
    inspiredBy: "ToastStack (repurposed to static deliverables fan-out, zero fake alerts)",
    conflicts: [],
  },

  // ── Learning Widgets ───────────────────────────────────────────────────────
  {
    id: "widget_syllabus-meter",
    name: "Syllabus Coverage Meter",
    slot: "features",
    moods: ["technical", "editorial", "minimal", "playful"],
    niches: ["coding", "trading", "exams", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "accent",
    inspiredBy: "ContextMeter (bar + dot-field toggle with rolling percentages)",
    conflicts: [],
  },
  {
    id: "widget_skill-mix",
    name: "Skill Mix Stacked Bars",
    slot: "features",
    moods: ["technical", "bold", "playful"],
    niches: ["trading", "coding", "exams"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "reduced",
    attentionLevel: "accent",
    inspiredBy: "StackedBars (interactive curriculum module mix, CSS transitions)",
    conflicts: [],
  },
  {
    id: "widget_course-compare",
    name: "Paid vs Free Class Swap",
    slot: "offer",
    moods: ["bold", "warm", "playful", "editorial"],
    niches: ["trading", "coding", "exams", "creator", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "accent",
    inspiredBy: "AssetSwap (two-slab comparison toggle with 180° flip arrow)",
    conflicts: [],
  },
  {
    id: "widget_outcome-checklist",
    name: "Interactive Outcome Checklist",
    slot: "steps",
    moods: ["playful", "warm", "editorial", "technical"],
    niches: ["coding", "exams", "design", "creator", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "full",
    attentionLevel: "accent",
    inspiredBy: "TodoTower (CSS stacked cards without heavy rigid-body physics)",
    conflicts: [],
  },
  {
    id: "widget_discipline-curve",
    name: "Learning Milestone Curve",
    slot: "stats",
    moods: ["technical", "cinematic", "editorial"],
    niches: ["trading", "coding", "exams"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "reduced",
    attentionLevel: "accent",
    inspiredBy: "Balance (Catmull-Rom smooth curve + milestone scrubber, no fake money)",
    conflicts: [],
  },

  // ── Ambient & Navigation ───────────────────────────────────────────────────
  {
    id: "ambient_curved-marquee",
    name: "Curved Outcome Marquee",
    slot: "ambient",
    moods: ["playful", "bold", "cinematic"],
    niches: ["creator", "design", "general"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "reduced",
    attentionLevel: "accent",
    inspiredBy: "CurvedLoop + TextLoop (SVG textPath, IntersectionObserver-parked)",
    conflicts: ["ambient_keyword-cascade"],
  },
  {
    id: "ambient_keyword-cascade",
    name: "Curriculum Keyword Cascade",
    slot: "ambient",
    moods: ["playful", "bold", "technical"],
    niches: ["coding", "design", "exams", "trading"],
    costTier: "light-js",
    aboveFoldSafe: false,
    mobileBehavior: "reduced",
    attentionLevel: "accent",
    inspiredBy: "FallingText (CSS spring drop triggered by IntersectionObserver, no matter-js)",
    conflicts: ["ambient_curved-marquee"],
  },
  {
    id: "ambient_scroll-ruler",
    name: "Scroll Ruler Progress",
    slot: "navbar",
    moods: ["technical", "editorial", "minimal"],
    niches: ["trading", "coding", "exams", "design", "general"],
    costTier: "light-js",
    aboveFoldSafe: true,
    mobileBehavior: "full",
    attentionLevel: "quiet",
    inspiredBy: "Ruler-tick scroll indicator",
    conflicts: [],
  },

  // ── Pro Section Variants ───────────────────────────────────────────────────
  { id: "navbar_pro1", name: "Editorial Rule Navbar", slot: "navbar", section: "navbar", moods: ["editorial", "warm", "minimal", "technical"], niches: ["trading", "coding", "exams", "design", "creator", "general"], costTier: "light-js", aboveFoldSafe: true, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "ScrollRulerProgress + crisp top bar", conflicts: [] },
  { id: "navbar_pro2", name: "Floating Pill Pro Navbar", slot: "navbar", section: "navbar", moods: ["bold", "playful", "cinematic"], niches: ["creator", "design", "exams", "general"], costTier: "css", aboveFoldSafe: true, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Minimal pill header", conflicts: [] },

  { id: "hero_pro1", name: "Editorial Split + Pass", slot: "hero-visual", section: "hero", moods: ["editorial", "warm", "minimal", "bold"], niches: ["general", "design", "creator", "exams", "trading"], costTier: "css", aboveFoldSafe: true, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Editorial headline + WorkshopTicketPass + ProLeadForm", conflicts: [] },
  { id: "hero_pro2", name: "Interactive Lab Split + Deck", slot: "hero-visual", section: "hero", moods: ["technical", "playful", "bold"], niches: ["coding", "trading", "exams", "design"], costTier: "light-js", aboveFoldSafe: true, mobileBehavior: "reduced", attentionLevel: "heroic", inspiredBy: "ModuleCardDeck + Blueprint/Rotating headline + ProLeadForm", conflicts: [] },
  { id: "hero_pro3", name: "Cinema Showcase + Scroll Frame", slot: "hero-visual", section: "hero", moods: ["cinematic", "bold", "warm"], niches: ["creator", "trading", "design", "general"], costTier: "light-js", aboveFoldSafe: true, mobileBehavior: "static-fallback", attentionLevel: "accent", inspiredBy: "ScrollExpandFrame / OrbitCardRing below hero copy + ProLeadForm", conflicts: [] },

  { id: "features_pro1", name: "Syllabus Meter + Pillars", slot: "features", section: "features", moods: ["technical", "editorial", "minimal", "warm"], niches: ["trading", "coding", "exams", "general"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "accent", inspiredBy: "ContextMeter adapted to SyllabusCoverageMeter", conflicts: [] },
  { id: "features_pro2", name: "Skill Mix + Keyword Cascade", slot: "features", section: "features", moods: ["playful", "bold", "technical", "cinematic"], niches: ["coding", "trading", "design", "exams"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "reduced", attentionLevel: "accent", inspiredBy: "StackedBars + FallingText CSS cascade", conflicts: [] },

  { id: "steps_pro1", name: "Interactive Outcome Checklist", slot: "steps", section: "steps", moods: ["playful", "warm", "technical", "bold"], niches: ["coding", "exams", "design", "creator", "general"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "accent", inspiredBy: "TodoTower CSS brick stack", conflicts: [] },
  { id: "steps_pro2", name: "Editorial Manifesto Steps", slot: "steps", section: "steps", moods: ["editorial", "minimal", "cinematic"], niches: ["trading", "design", "general", "creator"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Numbered editorial grid", conflicts: [] },

  { id: "mentor_pro1", name: "Mentor Frame + Intro Video", slot: "mentor", section: "mentor", moods: ["cinematic", "warm", "creator" as never, "editorial"].filter((m): m is MoodTag => ["editorial", "playful", "technical", "cinematic", "minimal", "warm", "bold"].includes(m)), niches: ["creator", "trading", "design", "general"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "static-fallback", attentionLevel: "accent", inspiredBy: "ScrollExpand intro video frame + social links", conflicts: [] },
  { id: "mentor_pro2", name: "Mentor Dossier Card", slot: "mentor", section: "mentor", moods: ["technical", "minimal", "bold"], niches: ["coding", "trading", "exams"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Minimal credential card", conflicts: [] },

  { id: "stats_pro1", name: "Curriculum Milestone Curve", slot: "stats", section: "stats", moods: ["technical", "cinematic", "editorial"], niches: ["trading", "coding", "exams"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "reduced", attentionLevel: "accent", inspiredBy: "Balance Catmull-Rom scrub curve", conflicts: [] },
  { id: "stats_pro2", name: "Editorial Fact Strip", slot: "stats", section: "stats", moods: ["minimal", "warm", "bold", "editorial"], niches: ["general", "creator", "design", "exams"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "RollingDigits + clean divider strip", conflicts: [] },

  { id: "testimonials_pro1", name: "Quotes + Emoji Reactions", slot: "proof", section: "testimonials", moods: ["playful", "warm", "bold", "editorial"], niches: ["creator", "exams", "general", "design", "trading"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "EmojiReactions without fake counts", conflicts: [] },
  { id: "testimonials_pro2", name: "Orbit / Editorial Quote Rail", slot: "proof", section: "testimonials", moods: ["cinematic", "minimal", "technical"], niches: ["coding", "design", "trading", "creator"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "static-fallback", attentionLevel: "accent", inspiredBy: "Carousel ring / HelpfulToggle", conflicts: [] },

  { id: "offer_pro1", name: "Paid vs Free Swap + Stack", slot: "offer", section: "offer", moods: ["bold", "playful", "technical", "warm"], niches: ["trading", "coding", "exams", "general"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "accent", inspiredBy: "AssetSwap + ToastStack static deliverables", conflicts: [] },
  { id: "offer_pro2", name: "Editorial Ticket Offer", slot: "offer", section: "offer", moods: ["editorial", "minimal", "cinematic"], niches: ["design", "creator", "trading", "general"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Perforated class pass + checklist", conflicts: [] },

  { id: "faq_pro1", name: "FAQ Rail + Helpful Toggle", slot: "faq", section: "faq", moods: ["technical", "editorial", "playful", "bold"], niches: ["trading", "coding", "exams", "general"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Like micro-burst + progress rail", conflicts: [] },
  { id: "faq_pro2", name: "Two-Column Quiet FAQ", slot: "faq", section: "faq", moods: ["minimal", "warm", "cinematic"], niches: ["design", "creator", "general"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Editorial two-column Q&A", conflicts: [] },

  { id: "cta_pro1", name: "Seal & Pass Callout", slot: "cta", section: "cta", moods: ["bold", "warm", "playful", "editorial"], niches: ["creator", "exams", "general", "trading"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "accent", inspiredBy: "CircularText CSS seal + CTA", conflicts: [] },
  { id: "cta_pro2", name: "Minimal Anchor Callout", slot: "cta", section: "cta", moods: ["minimal", "technical", "cinematic"], niches: ["coding", "design", "trading"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Restrained architectural CTA", conflicts: [] },

  { id: "footer_pro1", name: "Editorial Footer + Socials", slot: "footer", section: "footer", moods: ["editorial", "warm", "minimal", "cinematic"], niches: ["creator", "design", "general", "trading"], costTier: "css", aboveFoldSafe: false, mobileBehavior: "full", attentionLevel: "quiet", inspiredBy: "Clean typographic footer", conflicts: [] },
  { id: "footer_pro2", name: "Compact Footer + Curved Marquee", slot: "footer", section: "footer", moods: ["playful", "bold", "technical"], niches: ["coding", "exams", "creator"], costTier: "light-js", aboveFoldSafe: false, mobileBehavior: "reduced", attentionLevel: "quiet", inspiredBy: "CurvedLoop + TextLoop SVG marquee", conflicts: [] },
];

export function findRegistryEntry(id: string): RegistryEntry | undefined {
  return PRO_REGISTRY.find((e) => e.id === id);
}

export function backdropRegistryId(backdrop?: Backdrop): string | undefined {
  if (!backdrop) return undefined;
  return `backdrop_${backdrop}`;
}

export function entriesForSection(section: SectionKey): RegistryEntry[] {
  return PRO_REGISTRY.filter((e) => e.section === section);
}
