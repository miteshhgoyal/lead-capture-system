import type {
  Archetype,
  AttentionTag,
  ComponentVariantMap,
  DensityScale,
  SurfaceMode,
  Tone,
  VariantValue,
} from "./types";

export interface AxisDefinition<T extends VariantValue = VariantValue> {
  values: readonly T[];
  defaultValue: T;
}

export interface VariantComponentSpec {
  id: string;
  slot:
    | "backdrop"
    | "hero-headline"
    | "hero-visual"
    | "hero-section"
    | "features"
    | "steps"
    | "mentor"
    | "stats"
    | "proof"
    | "offer"
    | "faq"
    | "cta"
    | "footer";
  weight: "light" | "medium" | "heavy";
  footprint: "inline" | "section" | "bleed";
  attention: AttentionTag;
  unique?: string;
  needs?: {
    variableFont?: boolean;
    pointer?: boolean;
    webgl?: boolean;
  };
  archetypes: readonly Archetype[];
  tones: readonly Tone[];
  surfaces: readonly SurfaceMode[];
  variants: Record<string, AxisDefinition>;
}

const ALL_ARCHETYPES: readonly Archetype[] = [
  "webinar",
  "dev-tool",
  "consumer-app",
  "portfolio",
  "local-service",
  "editorial-luxury",
];
const ALL_TONES: readonly Tone[] = ["technical", "warm", "editorial", "playful"];
const BOTH_MODES: readonly SurfaceMode[] = ["light", "dark"];

/**
 * Full variant catalog for Pro components & backdrops.
 * Every axis default equals the original component look so legacy pages without
 * a saved `variantConfig` render identically.
 */
export const COMPONENT_VARIANT_SPECS: readonly VariantComponentSpec[] = [
  {
    id: "backdrop_cursor-grid",
    slot: "backdrop",
    weight: "medium",
    footprint: "bleed",
    attention: "quiet",
    needs: { pointer: true },
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      gridStyle: { values: ["lines", "dashed", "dots", "crosses"], defaultValue: "lines" },
      highlight: { values: ["area", "cell"], defaultValue: "area" },
      falloff: { values: ["linear", "smooth", "sharp"], defaultValue: "smooth" },
      ambient: { values: [true, false], defaultValue: false },
    },
  },
  {
    id: "headline_blueprint",
    slot: "hero-headline",
    weight: "light",
    footprint: "inline",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "portfolio", "local-service"],
    tones: ["technical", "editorial"],
    surfaces: BOTH_MODES,
    variants: {
      intro: { values: ["none", "type", "metrics"], defaultValue: "none" },
      lineStyle: { values: ["dashed", "solid"], defaultValue: "dashed" },
      align: { values: ["left", "center"], defaultValue: "left" },
      guides: { values: [true, false], defaultValue: true },
    },
  },
  {
    id: "headline_warp",
    slot: "hero-headline",
    weight: "medium",
    footprint: "inline",
    attention: "moment",
    unique: "warp-headline",
    needs: { pointer: true },
    archetypes: ["webinar", "consumer-app", "portfolio", "editorial-luxury"],
    tones: ["playful", "editorial", "technical"],
    surfaces: BOTH_MODES,
    variants: {
      lens: { values: ["bulge", "pinch", "swirl"], defaultValue: "bulge" },
      chromatic: { values: [false, true], defaultValue: false },
      idleDrift: { values: [false, true], defaultValue: false },
    },
  },
  {
    id: "visual_ascii-monogram",
    slot: "hero-visual",
    weight: "heavy",
    footprint: "bleed",
    attention: "moment",
    unique: "ascii-monogram",
    needs: { pointer: true },
    archetypes: ["dev-tool", "portfolio", "editorial-luxury", "webinar"],
    tones: ["technical", "editorial"],
    surfaces: BOTH_MODES,
    variants: {
      charset: { values: ["rampA", "rampB"], defaultValue: "rampA" },
      mode: { values: ["card", "hero"], defaultValue: "card" },
      waves: { values: [true, false], defaultValue: true },
      scramble: { values: [false, true], defaultValue: false },
    },
  },
  {
    id: "ambient_tools-marquee",
    slot: "cta",
    weight: "light",
    footprint: "bleed",
    attention: "normal",
    unique: "marquee",
    archetypes: ["webinar", "dev-tool", "consumer-app", "local-service"],
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      direction: { values: ["left", "right"], defaultValue: "left" },
      outline: { values: [false, true], defaultValue: false },
      speed: { values: ["normal", "slow"], defaultValue: "normal" },
    },
  },
  {
    id: "ambient_curved-marquee",
    slot: "footer",
    weight: "medium",
    footprint: "bleed",
    attention: "normal",
    unique: "marquee",
    archetypes: ["webinar", "consumer-app", "portfolio", "editorial-luxury"],
    tones: ["playful", "warm", "editorial"],
    surfaces: BOTH_MODES,
    variants: {
      shape: { values: ["wave", "arch", "line", "ring"], defaultValue: "wave" },
      ribbon: { values: [false, true], defaultValue: false },
      cross: { values: [false, true], defaultValue: false },
      outline: { values: [false, true], defaultValue: false },
      direction: { values: ["left", "right"], defaultValue: "left" },
    },
  },
  {
    id: "headline_rotating",
    slot: "hero-headline",
    weight: "light",
    footprint: "inline",
    attention: "moment",
    archetypes: ["webinar", "dev-tool", "consumer-app", "local-service"],
    tones: ["playful", "technical", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      effect: { values: ["slide", "flip", "blur", "scale", "drop"], defaultValue: "slide" },
      highlight: { values: ["pill", "underline", "bracket", "none"], defaultValue: "pill" },
      staggerFrom: { values: ["first", "center", "last"], defaultValue: "first" },
    },
  },
  {
    id: "headline_proximity",
    slot: "hero-headline",
    weight: "medium",
    footprint: "inline",
    attention: "moment",
    needs: { variableFont: true, pointer: true },
    archetypes: ["dev-tool", "portfolio", "editorial-luxury", "consumer-app"],
    tones: ["editorial", "technical", "playful"],
    surfaces: BOTH_MODES,
    variants: {
      falloff: { values: ["linear", "exponential", "gaussian"], defaultValue: "exponential" },
      idleWave: { values: [false, true], defaultValue: false },
      lift: { values: [false, true], defaultValue: false },
    },
  },
  {
    id: "headline_seal",
    slot: "hero-headline",
    weight: "light",
    footprint: "inline",
    attention: "normal",
    archetypes: ["webinar", "portfolio", "editorial-luxury", "local-service"],
    tones: ["warm", "editorial", "playful"],
    surfaces: BOTH_MODES,
    variants: {
      ring: { values: ["thin", "double", "dashed"], defaultValue: "thin" },
      fill: { values: ["accent", "ink", "outline"], defaultValue: "accent" },
      direction: { values: ["cw", "ccw"], defaultValue: "cw" },
      hover: { values: ["pause", "speedUp", "slowDown"], defaultValue: "pause" },
    },
  },
  {
    id: "ambient_keyword-cascade",
    slot: "features",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "consumer-app", "portfolio"],
    tones: ["playful", "technical", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      variant: { values: ["tiles", "text"], defaultValue: "tiles" },
      split: { values: ["words", "letters"], defaultValue: "words" },
      trigger: { values: ["scroll", "click", "hover"], defaultValue: "scroll" },
      order: { values: ["sequential", "center-out"], defaultValue: "sequential" },
    },
  },
  {
    id: "visual_scroll-expand",
    slot: "mentor",
    weight: "medium",
    footprint: "bleed",
    attention: "moment",
    unique: "scroll-expand",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      media: { values: ["gradient", "image", "video"], defaultValue: "gradient" },
      radius: { values: ["soft", "sharp", "pill"], defaultValue: "soft" },
      zoom: { values: [false, true], defaultValue: false },
      sticky: { values: [false, true], defaultValue: false },
    },
  },
  {
    id: "visual_module-deck",
    slot: "hero-visual",
    weight: "medium",
    footprint: "section",
    attention: "moment",
    unique: "module-deck",
    needs: { pointer: true },
    archetypes: ["webinar", "consumer-app", "portfolio", "editorial-luxury"],
    tones: ["playful", "editorial", "warm", "technical"],
    surfaces: BOTH_MODES,
    variants: {
      auto: { values: [false, true], defaultValue: false },
      skew: { values: ["subtle", "dramatic", "flat"], defaultValue: "subtle" },
    },
  },
  {
    id: "visual_orbit-ring",
    slot: "hero-visual",
    weight: "medium",
    footprint: "section",
    attention: "moment",
    unique: "orbit-ring",
    archetypes: ["webinar", "consumer-app", "portfolio", "editorial-luxury"],
    tones: ["playful", "editorial", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      spin: { values: ["manual", "slow"], defaultValue: "manual" },
      float: { values: [false, true], defaultValue: false },
      depth: { values: ["deep", "flat"], defaultValue: "deep" },
    },
  },
  {
    id: "widget_skill-mix",
    slot: "features",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "consumer-app", "local-service"],
    tones: ["technical", "playful"],
    surfaces: BOTH_MODES,
    variants: {
      colour: { values: ["Accent", "Mono"], defaultValue: "Accent" },
      periodToggle: { values: [true, false], defaultValue: true },
    },
  },
  {
    id: "widget_syllabus-meter",
    slot: "features",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "consumer-app", "portfolio"],
    tones: ["technical", "editorial", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      view: { values: ["bar", "dots"], defaultValue: "bar" },
      colour: { values: ["Accent", "Mono"], defaultValue: "Accent" },
    },
  },
  {
    id: "widget_course-compare",
    slot: "offer",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      layout: { values: ["stacked", "side-by-side"], defaultValue: "stacked" },
      highlightStyle: { values: ["accent-border", "solid-contrast"], defaultValue: "accent-border" },
    },
  },
  {
    id: "proof_deliverables-stack",
    slot: "offer",
    weight: "light",
    footprint: "section",
    attention: "normal",
    unique: "deliverables-stack",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      peek: { values: ["compact", "spread"], defaultValue: "compact" },
      gap: { values: ["tight", "airy"], defaultValue: "tight" },
    },
  },
  {
    id: "proof_reactions",
    slot: "proof",
    weight: "light",
    footprint: "inline",
    attention: "quiet",
    archetypes: ["webinar", "consumer-app", "local-service", "portfolio"],
    tones: ["playful", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      set: { values: ["Work", "Classic", "Hearts"], defaultValue: "Work" },
      pillStyle: { values: ["outline", "soft"], defaultValue: "outline" },
    },
  },
  {
    id: "proof_helpful",
    slot: "proof",
    weight: "light",
    footprint: "inline",
    attention: "quiet",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      effect: { values: ["Bloom", "Firework"], defaultValue: "Bloom" },
      color: { values: ["accent", "ink"], defaultValue: "accent" },
    },
  },
  {
    id: "widget_outcome-checklist",
    slot: "steps",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      mode: { values: ["list", "stack-fall"], defaultValue: "list" },
      accentCheck: { values: [true, false], defaultValue: true },
    },
  },
  {
    id: "widget_discipline-curve",
    slot: "stats",
    weight: "light",
    footprint: "section",
    attention: "normal",
    needs: { pointer: true },
    archetypes: ["webinar", "dev-tool", "consumer-app", "local-service"],
    tones: ["technical", "editorial"],
    surfaces: BOTH_MODES,
    variants: {
      window: { values: ["1H", "4H", "1D"], defaultValue: "4H" },
      gridLines: { values: [true, false], defaultValue: true },
    },
  },
  {
    id: "visual_session-flow",
    slot: "hero-visual",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "local-service"],
    tones: ["technical", "editorial"],
    surfaces: BOTH_MODES,
    variants: {
      connector: { values: ["dashed", "solid"], defaultValue: "dashed" },
      surface: { values: ["dots", "plain"], defaultValue: "dots" },
    },
  },
  {
    id: "visual_ticket-pass",
    slot: "hero-visual",
    weight: "light",
    footprint: "section",
    attention: "normal",
    unique: "ticket-pass",
    archetypes: ["webinar", "editorial-luxury", "local-service", "portfolio"],
    tones: ["editorial", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      notch: { values: ["perforated", "ruled"], defaultValue: "perforated" },
      specDensity: { values: ["3-col", "minimal"], defaultValue: "3-col" },
    },
  },
  {
    id: "proof_sticker-board",
    slot: "hero-visual",
    weight: "light",
    footprint: "inline",
    attention: "normal",
    unique: "sticker-board",
    archetypes: ["webinar", "consumer-app", "portfolio"],
    tones: ["playful", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      tilt: { values: ["organic", "level"], defaultValue: "organic" },
      badgeTone: { values: ["mixed", "mono"], defaultValue: "mixed" },
    },
  },
  {
    id: "widget_elastic-pills",
    slot: "features",
    weight: "light",
    footprint: "section",
    attention: "normal",
    archetypes: ["webinar", "dev-tool", "consumer-app", "local-service"],
    tones: ["playful", "technical", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      pillShape: { values: ["rounded", "sharp"], defaultValue: "rounded" },
      indicator: { values: ["slide", "underline"], defaultValue: "slide" },
    },
  },
  {
    id: "widget_flashcards",
    slot: "faq",
    weight: "light",
    footprint: "section",
    attention: "normal",
    unique: "flashcards",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      cardStyle: { values: ["bordered", "inverted"], defaultValue: "bordered" },
      indicator: { values: ["dots", "fraction"], defaultValue: "dots" },
    },
  },
  {
    id: "widget_before-after",
    slot: "offer",
    weight: "light",
    footprint: "section",
    attention: "normal",
    needs: { pointer: true },
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      initialSplit: { values: [35, 50, 65], defaultValue: 50 },
      handleStyle: { values: ["pill", "line"], defaultValue: "pill" },
    },
  },
  {
    id: "widget_session-agenda",
    slot: "steps",
    weight: "light",
    footprint: "section",
    attention: "quiet",
    archetypes: ALL_ARCHETYPES,
    tones: ["editorial", "technical", "warm"],
    surfaces: BOTH_MODES,
    variants: {
      density: { values: ["compact", "spacious"], defaultValue: "compact" },
      indexStyle: { values: ["badge", "plain"], defaultValue: "badge" },
    },
  },
  {
    id: "hero_pro7",
    slot: "hero-section",
    weight: "medium",
    footprint: "bleed",
    attention: "moment",
    archetypes: ALL_ARCHETYPES,
    tones: ALL_TONES,
    surfaces: BOTH_MODES,
    variants: {
      alignment: { values: ["left", "split-right"], defaultValue: "left" },
      stageMode: { values: ["editorial-type", "ascii-monogram", "interactive-grid"], defaultValue: "editorial-type" },
      displayWeight: { values: ["bold", "regular"], defaultValue: "bold" },
    },
  },
];

const SPEC_MAP = new Map<string, VariantComponentSpec>(
  COMPONENT_VARIANT_SPECS.map((spec) => [spec.id, spec])
);

export function getVariantSpec(componentId: string): VariantComponentSpec | undefined {
  return SPEC_MAP.get(componentId);
}

/** Counts every exposed variant axis across all registered components. */
export function getExposedAxesCount(): number {
  return COMPONENT_VARIANT_SPECS.reduce((sum, spec) => sum + Object.keys(spec.variants).length, 0);
}

/**
 * Defensive variant resolver: falls back to current legacy-compatible defaults whenever
 * `variantConfig` is missing (older saved pages) or omits a component/axis.
 */
export function resolveVariant<T extends object = Record<string, VariantValue>>(
  componentId: string,
  variantConfig?: ComponentVariantMap | null
): T {
  const spec = SPEC_MAP.get(componentId);
  if (!spec) return {} as T;

  const stored = variantConfig?.[componentId] ?? {};
  const resolved: Record<string, VariantValue> = {};
  for (const [axis, def] of Object.entries(spec.variants)) {
    const candidate = stored[axis];
    resolved[axis] =
      candidate !== undefined && def.values.includes(candidate) ? candidate : def.defaultValue;
  }
  return resolved as T;
}

/** Samples one coherent variant setting per axis for a given component using the seeded RNG. */
export function sampleComponentVariants(
  componentId: string,
  rng: () => number,
  options?: { archetype?: Archetype; density?: DensityScale }
): Record<string, VariantValue> {
  const spec = SPEC_MAP.get(componentId);
  if (!spec) return {};
  const out: Record<string, VariantValue> = {};
  for (const [axis, def] of Object.entries(spec.variants)) {
    let pool = [...def.values];
    if (axis === "gap" && options?.density === "airy") {
      pool = ["airy"];
    } else if (componentId === "hero_pro7" && axis === "stageMode" && options?.archetype) {
      if (options.archetype === "dev-tool") pool = ["ascii-monogram", "interactive-grid", "editorial-type"];
      else if (options.archetype === "editorial-luxury" || options.archetype === "portfolio") {
        pool = ["editorial-type", "ascii-monogram", "editorial-type"];
      }
    }
    const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    out[axis] = pool[idx];
  }
  return out;
}

/** Builds a full deterministic `ComponentVariantMap` covering every spec component. */
export function buildVariantConfig(
  rng: () => number,
  options?: { archetype?: Archetype; density?: DensityScale; overrides?: ComponentVariantMap }
): ComponentVariantMap {
  const map: ComponentVariantMap = {};
  for (const spec of COMPONENT_VARIANT_SPECS) {
    map[spec.id] = {
      ...sampleComponentVariants(spec.id, rng, options),
      ...(options?.overrides?.[spec.id] ?? {}),
    };
  }
  return map;
}
