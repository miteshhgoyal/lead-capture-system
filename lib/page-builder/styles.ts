import type {
  Backdrop,
  ButtonStyle,
  FontPairingId,
  MoodTag,
  NicheTag,
  ProMotionPresetId,
  RadiusStyle,
  Surface,
  TypeStyle,
} from "./types";

export interface FontPairingSpec {
  id: FontPairingId;
  label: string;
  displayVar: string;
  bodyVar: string;
  monoVar?: string;
}

export const FONT_PAIRINGS: Record<FontPairingId, FontPairingSpec> = {
  "inter-tight": {
    id: "inter-tight",
    label: "Inter + Inter Tight",
    displayVar: "var(--font-roobert)",
    bodyVar: "var(--font-inter)",
  },
  "fraunces-jakarta": {
    id: "fraunces-jakarta",
    label: "Fraunces + Plus Jakarta Sans",
    displayVar: "var(--font-fraunces)",
    bodyVar: "var(--font-jakarta)",
  },
  "space-mono": {
    id: "space-mono",
    label: "Space Grotesk + IBM Plex Mono",
    displayVar: "var(--font-space)",
    bodyVar: "var(--font-inter)",
    monoVar: "var(--font-ibm-mono)",
  },
  "syne-inter": {
    id: "syne-inter",
    label: "Syne + Inter",
    displayVar: "var(--font-syne)",
    bodyVar: "var(--font-inter)",
  },
  "serif-dm": {
    id: "serif-dm",
    label: "Instrument Serif + DM Sans",
    displayVar: "var(--font-instrument)",
    bodyVar: "var(--font-dm-sans)",
  },
  "bricolage-inter": {
    id: "bricolage-inter",
    label: "Bricolage Grotesque + Inter",
    displayVar: "var(--font-bricolage)",
    bodyVar: "var(--font-inter)",
  },
  "jakarta-jetbrains": {
    id: "jakarta-jetbrains",
    label: "Plus Jakarta Sans + JetBrains Mono",
    displayVar: "var(--font-jakarta)",
    bodyVar: "var(--font-jakarta)",
    monoVar: "var(--font-jetbrains)",
  },
};

export interface StyleSpec {
  id: string;
  name: string;
  summary: string;
  moods: readonly MoodTag[];
  niches: readonly NicheTag[];
  paletteIds: readonly string[];
  fontPairing: FontPairingId;
  backdrop: Backdrop;
  allowedBackdrops: readonly Backdrop[];
  surface: Surface;
  buttonStyle: ButtonStyle;
  radius: RadiusStyle;
  typeStyle: TypeStyle;
  motionPreset: ProMotionPresetId;
  /** Optional headline treatment IDs allowed in this style (empty/omitted = plain crisp H1). */
  headlineTreatments: readonly string[];
}

export const PRO_STYLES: readonly StyleSpec[] = [
  {
    id: "editorial-journal",
    name: "Editorial Journal",
    summary: "Warm serif headings, notebook rule backdrop, calm reading cadence.",
    moods: ["editorial", "warm"],
    niches: ["general", "design", "exams", "trading"],
    paletteIds: ["mono-soft", "ink"],
    fontPairing: "fraunces-jakarta",
    backdrop: "ruled-paper",
    allowedBackdrops: ["ruled-paper", "noise"],
    surface: "outline",
    buttonStyle: "outline",
    radius: "sharp",
    typeStyle: "light",
    motionPreset: "editorial-calm",
    headlineTreatments: ["headline_editorial", "headline_seal"],
  },
  {
    id: "studio-minimal",
    name: "Studio Minimal",
    summary: "Restrained Swiss typography, generous whitespace, zero noisy chrome.",
    moods: ["minimal", "editorial"],
    niches: ["design", "coding", "creator", "general"],
    paletteIds: ["ink", "complementary"],
    fontPairing: "inter-tight",
    backdrop: "dots",
    allowedBackdrops: ["dots", "mesh"],
    surface: "solid",
    buttonStyle: "solid",
    radius: "soft",
    typeStyle: "tight",
    motionPreset: "crisp-minimal",
    headlineTreatments: ["headline_editorial", "headline_none"],
  },
  {
    id: "terminal-blueprint",
    name: "Terminal Blueprint",
    summary: "Architectural grid lines, technical monospace accents, crisp precision.",
    moods: ["technical", "minimal"],
    niches: ["coding", "trading", "exams"],
    paletteIds: ["analogous-cool", "mono-deep"],
    fontPairing: "space-mono",
    backdrop: "blueprint",
    allowedBackdrops: ["blueprint", "graph-paper"],
    surface: "outline",
    buttonStyle: "solid",
    radius: "sharp",
    typeStyle: "tight",
    motionPreset: "technical-snap",
    headlineTreatments: ["headline_blueprint", "headline_rotating"],
  },
  {
    id: "cinema-stage",
    name: "Cinema Stage",
    summary: "Expressive display type, topographic contours, glass depth.",
    moods: ["cinematic", "bold"],
    niches: ["creator", "trading", "design"],
    paletteIds: ["split-complement", "vivid-shift"],
    fontPairing: "syne-inter",
    backdrop: "topographic",
    allowedBackdrops: ["topographic", "aurora"],
    surface: "glass",
    buttonStyle: "gradient",
    radius: "round",
    typeStyle: "bold",
    motionPreset: "cinematic-rise",
    headlineTreatments: ["headline_rotating", "headline_proximity", "headline_warp"],
  },
  {
    id: "warm-atelier",
    name: "Warm Atelier",
    summary: "Approachable serif warmth, soft pill buttons, mentor-first rhythm.",
    moods: ["warm", "editorial"],
    niches: ["creator", "general", "exams"],
    paletteIds: ["analogous-warm", "pastel-wash"],
    fontPairing: "serif-dm",
    backdrop: "dot-matrix",
    allowedBackdrops: ["dot-matrix", "ruled-paper"],
    surface: "solid",
    buttonStyle: "pill",
    radius: "round",
    typeStyle: "airy",
    motionPreset: "warm-glide",
    headlineTreatments: ["headline_editorial", "headline_seal"],
  },
  {
    id: "bold-campus",
    name: "Bold Campus",
    summary: "High-conviction display type, crisp glow cards, energetic structure.",
    moods: ["bold", "playful"],
    niches: ["exams", "creator", "general"],
    paletteIds: ["vivid-shift", "triadic"],
    fontPairing: "bricolage-inter",
    backdrop: "grid",
    allowedBackdrops: ["grid", "dot-matrix"],
    surface: "glow",
    buttonStyle: "pill",
    radius: "round",
    typeStyle: "bold",
    motionPreset: "spring-snappy",
    headlineTreatments: ["headline_rotating", "headline_seal", "headline_warp"],
  },
  {
    id: "interactive-lab",
    name: "Interactive Lab",
    summary: "Tactile graph paper canvas, hands-on curriculum widgets, crisp monospace notes.",
    moods: ["playful", "technical"],
    niches: ["coding", "trading", "design"],
    paletteIds: ["analogous-cool", "triadic"],
    fontPairing: "jakarta-jetbrains",
    backdrop: "graph-paper",
    allowedBackdrops: ["graph-paper", "blueprint"],
    surface: "solid",
    buttonStyle: "solid",
    radius: "soft",
    typeStyle: "classic",
    motionPreset: "spring-snappy",
    headlineTreatments: ["headline_proximity", "headline_blueprint", "headline_rotating"],
  },
];

export function findStyleSpec(id?: string | null): StyleSpec | null {
  if (!id) return null;
  return PRO_STYLES.find((s) => s.id === id) ?? null;
}
