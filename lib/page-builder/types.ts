/**
 * Shared types for the per-partner landing page system.
 *
 * Everything in this folder is plain TypeScript (no React) so the generator can run in
 * route handlers, scripts and tests without pulling in the component tree.
 */

export const SECTION_KEYS = [
  "navbar",
  "hero",
  "features",
  "steps",
  "mentor",
  "stats",
  "testimonials",
  "offer",
  "faq",
  "cta",
  "footer",
] as const;
/** The original sections. Every saved page carries all of them. */
export type CoreSectionKey = (typeof SECTION_KEYS)[number];

/** Sections added later (Pro pages only). Pages saved before them simply don't have these. */
export const EXTRA_SECTION_KEYS = ["topics", "audience", "outcomes", "compare", "agenda"] as const;
export type ExtraSectionKey = (typeof EXTRA_SECTION_KEYS)[number];

export const ALL_SECTION_KEYS = [...SECTION_KEYS, ...EXTRA_SECTION_KEYS] as const;
export type SectionKey = CoreSectionKey | ExtraSectionKey;

/** The id a section falls back to when nothing valid is stored. Extra sections have Pro layouts only. */
export function defaultVariantId(section: SectionKey): string {
  return (EXTRA_SECTION_KEYS as readonly string[]).includes(section) ? `${section}_pro1` : `${section}_1`;
}

/** Sections that are shuffled. navbar is always first, hero second, cta then footer last. */
export const MIDDLE_SECTION_KEYS = [
  "features",
  "steps",
  "mentor",
  "stats",
  "testimonials",
  "offer",
  "faq",
] as const satisfies readonly SectionKey[];
export type MiddleSectionKey = (typeof MIDDLE_SECTION_KEYS)[number];

/**
 * How many layout variants each section ships with. Variants 1..N-of-the-original-set are the first
 * designs and stay exactly as they were (saved pages reference them by id); the rest were added later.
 */
export const VARIANT_COUNTS: Record<SectionKey, number> = {
  navbar: 9,
  hero: 12,
  features: 12,
  steps: 9,
  mentor: 9,
  stats: 9,
  testimonials: 9,
  offer: 9,
  faq: 9,
  cta: 9,
  footer: 9,
  topics: 0,
  audience: 0,
  outcomes: 0,
  compare: 0,
  agenda: 0,
};

export function variantId(section: SectionKey, n: number): string {
  return `${section}_${n}`;
}

export function variantIds(section: SectionKey): string[] {
  return Array.from({ length: VARIANT_COUNTS[section] }, (_, i) => variantId(section, i + 1));
}

/* ── Icons (rendered through lucide-react, see components/ui/icons.tsx) ───────── */

export const ICON_KEYS = [
  "trend",
  "shield",
  "candles",
  "brain",
  "video",
  "zap",
  "users",
  "target",
  "send",
  "lock",
  "clock",
  "gift",
  "badge",
  "graduation",
  "chart",
  "message",
  "book",
  "calendar",
] as const;
export type IconKey = (typeof ICON_KEYS)[number];

/* ── Theme ─────────────────────────────────────────────────────────────────── */

export const ANIMATION_STYLES = ["none", "soft-fade", "bold-slide", "typewriter", "blur-stagger"] as const;
export type AnimationStyle = (typeof ANIMATION_STYLES)[number];

export type RadiusStyle = "sharp" | "soft" | "round";
export type ButtonStyle = "solid" | "gradient" | "outline" | "pill";
/** Inter is the only typeface; these presets change weight, tracking and case only. */
export type TypeStyle = "classic" | "bold" | "light" | "tight" | "airy";

/** The fixed atmosphere behind every section. Absent on pages saved before backdrops existed (= "blobs"). */
export const LEGACY_BACKDROPS = ["blobs", "aurora", "grid", "dots", "beams", "mesh", "noise"] as const;
export const PRO_BACKDROPS = ["graph-paper", "ruled-paper", "blueprint", "topographic", "dot-matrix", "fine-grid", "cross-grid", "diagonal-lines", "pinstripes", "columns", "rings", "halftone", "spotlight", "horizon", "corner-glow", "waves", "isometric", "checker", "plus-field", "arches"] as const;
export const BACKDROPS = [...LEGACY_BACKDROPS, ...PRO_BACKDROPS] as const;
export type Backdrop = (typeof BACKDROPS)[number];

/** How cards look page-wide. Absent on older pages (= "solid"). */
export const SURFACES = ["solid", "glass", "glow", "outline"] as const;
export type Surface = (typeof SURFACES)[number];

export const ARCHETYPES = [
  "webinar",
  "dev-tool",
  "consumer-app",
  "portfolio",
  "local-service",
  "editorial-luxury",
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const CTA_MODES = ["form", "button", "call", "email"] as const;
export type CtaMode = (typeof CTA_MODES)[number];

export const TONES = ["technical", "warm", "editorial", "playful"] as const;
export type Tone = (typeof TONES)[number];

export type SurfaceMode = "light" | "dark";
export type DisplayScale = "standard" | "large" | "oversized";
export type DensityScale = "airy" | "balanced" | "dense";
export type AccentSpend = "rare" | "measured";
export type ContrastPlan = "none-after-hero" | "proof-strip" | "mid-invert" | "closing-invert" | "double";
export type BandHeightRhythm = "compact" | "standard" | "tall" | "bleed";
export type AttentionTag = "quiet" | "normal" | "moment";

export interface Brief {
  archetype: Archetype;
  brandName?: string;
  tagline?: string;
  offer?: string;
  audience?: string;
  primaryCta?: string;
  ctaMode: CtaMode;
  proof?: string[];
  keywords?: string[];
  tone?: Tone;
  phone?: string;
  email?: string;
  ctaHref?: string;
}

export type VariantValue = string | number | boolean;
export type ComponentVariantMap = Record<string, Record<string, VariantValue>>;

export interface ArtDirectionSpec {
  family: string;
  mode: SurfaceMode;
  paletteId: string;
  fontPairing: FontPairingId;
  displayScale: DisplayScale;
  density: DensityScale;
  radius: RadiusStyle;
  buttonStyle: ButtonStyle;
  surface: Surface;
  typeStyle: TypeStyle;
  backdrop: Backdrop;
  motionPreset: ProMotionPresetId;
  accentSpend: AccentSpend;
  contrastPlan: ContrastPlan;
  moment: SectionKey;
  quietSlots: SectionKey[];
  invertedSections: SectionKey[];
  sectionRhythm: Partial<Record<SectionKey, BandHeightRhythm>>;
}

export type NicheTag = "trading" | "coding" | "exams" | "design" | "creator" | "general";
export type MoodTag = "editorial" | "playful" | "technical" | "cinematic" | "minimal" | "warm" | "bold";

export type FontPairingId =
  | RuntimeFontPairingId
  | "inter-tight"
  | "fraunces-jakarta"
  | "space-mono"
  | "syne-inter"
  | "serif-dm"
  | "bricolage-inter"
  | "jakarta-jetbrains";

/** Pairings loaded at view time from Google Fonts / Fontshare (see lib/page-builder/fonts.ts). */
export type RuntimeFontPairingId = import("./fonts").RuntimeFontPairingId;

export type ProMotionPresetId =
  | "editorial-calm"
  | "crisp-minimal"
  | "technical-snap"
  | "cinematic-rise"
  | "warm-glide"
  | "spring-snappy";

export interface ThemeConfig {
  paletteId: string;
  radius: RadiusStyle;
  buttonStyle: ButtonStyle;
  typeStyle: TypeStyle;
  animationStyle: AnimationStyle;
  backdrop?: Backdrop;
  surface?: Surface;
  /** Optional Pro Library fields (absent on legacy/existing pages). */
  styleId?: string;
  fontPairing?: FontPairingId;
  headlineTreatment?: string;
  motionPreset?: ProMotionPresetId;
  niche?: NicheTag;
  /** Optional Generator v2 art-direction, variant & archetype metadata (absent on legacy pages). */
  archetype?: Archetype;
  mode?: SurfaceMode;
  displayScale?: DisplayScale;
  density?: DensityScale;
  accentSpend?: AccentSpend;
  contrastPlan?: ContrastPlan;
  templateId?: string;
  invertedSections?: SectionKey[];
  sectionRhythm?: Partial<Record<SectionKey, BandHeightRhythm>>;
  artDirection?: ArtDirectionSpec;
  variantConfig?: ComponentVariantMap;
  brief?: Partial<Brief>;
}

/* ── Content (one shape per section; every variant of a section shares it) ───── */

export type NavLinkKey = "features" | "steps" | "mentor" | "offer" | "testimonials" | "faq";

export interface NavbarContent {
  ctaLabel: string;
  links: Record<NavLinkKey, string>;
}

export interface HeroHighlight {
  icon: IconKey;
  title: string;
  body: string;
}

export interface HeroContent {
  /** Small pill above the headline. Empty string falls back to the site trust line. */
  badge: string;
  headline: string;
  subheadline: string;
  mobileCta: string;
  highlights: HeroHighlight[];
}

export type FeatureVisual = "area" | "risk" | "candles" | "discipline";

export interface FeatureItem {
  icon: IconKey;
  title: string;
  body: string;
  visual?: FeatureVisual;
}

export interface FeaturesContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: FeatureItem[];
}

export interface StepsContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: { title: string; body: string }[];
}

export interface MentorContent {
  role: string;
  badge: string;
  title: string;
  body: string;
  ctaLabel: string;
}

export interface StatItem {
  /** Animated counter target. Omit and set `text` for a static value. */
  end?: number;
  decimals?: number;
  suffix?: string;
  text?: string;
  label: string;
}

export interface StatsContent {
  items: StatItem[];
}

/** Heading copy only. The quotes themselves come from the partner's own testimonials. */
export interface TestimonialsContent {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface OfferContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  priceNote: string;
  items: string[];
  ctaLabel: string;
}

export interface FaqContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Omitted means "use the admin-editable FAQs from site settings". */
  items?: { q: string; a: string }[];
}

export interface CtaContent {
  eyebrow: string;
  title: string;
  body: string;
  button: string;
}

export interface FooterContent {
  tagline: string;
}

export interface MetaContent {
  title: string;
  description: string;
}

export interface TopicsContent {
  title: string;
  items: string[];
}

export interface AudienceContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  fitLabel: string;
  notFitLabel: string;
  fit: string[];
  notFit: string[];
}

export interface OutcomesContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: { icon: IconKey; title: string; body: string }[];
}

export interface CompareContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  beforeLabel: string;
  afterLabel: string;
  rows: { topic: string; before: string; after: string }[];
}

export interface AgendaContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: { label: string; title: string; body: string }[];
}

export interface SectionContentMap {
  topics: TopicsContent;
  audience: AudienceContent;
  outcomes: OutcomesContent;
  compare: CompareContent;
  agenda: AgendaContent;
  navbar: NavbarContent;
  hero: HeroContent;
  features: FeaturesContent;
  steps: StepsContent;
  mentor: MentorContent;
  stats: StatsContent;
  testimonials: TestimonialsContent;
  offer: OfferContent;
  faq: FaqContent;
  cta: CtaContent;
  footer: FooterContent;
}

/** Content as stored: the chosen pool entry id plus a copy of its text (placeholders unresolved). */
export type StoredContent<T> = T & { id: string };

export type ContentConfig = {
  [K in CoreSectionKey]: StoredContent<SectionContentMap[K]>;
} & {
  [K in ExtraSectionKey]?: StoredContent<SectionContentMap[K]>;
} & { meta: StoredContent<MetaContent> };

export type LayoutConfig = Record<CoreSectionKey, string> & Partial<Record<ExtraSectionKey, string>>;

/** Everything the generator persists on a partner. */
export interface PartnerPageConfig {
  seed: number;
  layoutConfig: LayoutConfig;
  contentConfig: ContentConfig;
  themeConfig: ThemeConfig;
  sectionOrder: SectionKey[];
  archetype?: Archetype;
  templateId?: string;
  artDirection?: ArtDirectionSpec;
  variantConfig?: ComponentVariantMap;
}

export interface PartnerTestimonial {
  name: string;
  role?: string;
  quote: string;
}

export interface PartnerSocialLinks {
  youtube?: string;
  instagram?: string;
  twitter?: string;
  website?: string;
}

/** Optional per-section history & lock metadata for Partner/Admin section controls. */
export type SectionHistoryMap = Partial<Record<SectionKey, string[]>>;
