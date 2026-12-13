/**
 * Extra font pairings. They are plain data and load at view time through one stylesheet link per font
 * provider, so a page only ever downloads the two families it uses and the build needs no font files.
 */
import type { MoodTag } from "./types";

type Source = "google" | "fontshare";

export interface Family {
  name: string;
  source: Source;
  kind: "sans" | "serif";
  /** Weights to request. Single-weight display faces list only that weight. */
  weights: readonly number[];
}

const g = (name: string, weights: readonly number[] = [400, 500, 600, 700], kind: Family["kind"] = "sans"): Family => ({
  name,
  source: "google",
  kind,
  weights,
});
const s = (name: string, weights?: readonly number[]) => g(name, weights ?? [400, 500, 600, 700], "serif");
const f = (name: string, weights: readonly number[] = [400, 500, 600, 700], kind: Family["kind"] = "sans"): Family => ({
  name,
  source: "fontshare",
  kind,
  weights,
});

const INTER = g("Inter");

interface PairingDef {
  display: Family;
  body: Family;
  moods: readonly MoodTag[];
}

const p = (display: Family, body: Family, ...moods: MoodTag[]): PairingDef => ({ display, body, moods });

const DM_SANS = g("DM Sans");
const MANROPE = g("Manrope");
const FIGTREE = g("Figtree");
const WORK = g("Work Sans");
const SOURCE = g("Source Sans 3");
const SATOSHI = f("Satoshi", [400, 500, 700]);
const GENERAL = f("General Sans");
const SWITZER = f("Switzer");

export const RUNTIME_PAIRINGS = {
  "dm-sans": p(DM_SANS, DM_SANS, "minimal", "playful", "warm"),
  manrope: p(MANROPE, MANROPE, "minimal", "technical"),
  "outfit-figtree": p(g("Outfit"), FIGTREE, "playful", "bold", "minimal"),
  "sora-inter": p(g("Sora"), INTER, "technical", "bold"),
  "urbanist-nunito": p(g("Urbanist"), g("Nunito Sans"), "playful", "warm"),
  onest: p(g("Onest"), g("Onest"), "minimal", "editorial"),
  geist: p(g("Geist"), g("Geist"), "technical", "minimal"),
  figtree: p(FIGTREE, FIGTREE, "warm", "playful"),
  "lexend-source": p(g("Lexend"), SOURCE, "minimal", "warm"),
  "poppins-inter": p(g("Poppins"), INTER, "playful", "bold"),
  "montserrat-source": p(g("Montserrat"), SOURCE, "bold", "cinematic"),
  "albert-sans": p(g("Albert Sans"), g("Albert Sans"), "minimal", "editorial"),
  "be-vietnam": p(g("Be Vietnam Pro"), g("Be Vietnam Pro"), "warm", "minimal"),
  "schibsted-inter": p(g("Schibsted Grotesk"), INTER, "editorial", "technical"),
  "instrument-sans": p(g("Instrument Sans"), g("Instrument Sans"), "editorial", "minimal"),
  "redhat": p(g("Red Hat Display"), g("Red Hat Text"), "technical", "bold"),
  "archivo-public": p(g("Archivo"), g("Public Sans"), "bold", "technical"),
  "franklin": p(g("Libre Franklin"), g("Libre Franklin"), "editorial", "bold"),
  "rubik-worksans": p(g("Rubik"), WORK, "playful", "warm"),
  "space-dm": p(g("Space Grotesk"), DM_SANS, "technical", "cinematic"),
  "newsreader-inter": p(s("Newsreader", [400, 500, 600]), INTER, "editorial", "warm"),
  "lora-worksans": p(s("Lora"), WORK, "warm", "editorial"),
  "playfair-source": p(s("Playfair Display"), SOURCE, "editorial", "cinematic"),
  "dmserif-dmsans": p(s("DM Serif Display", [400]), DM_SANS, "editorial", "warm", "cinematic"),
  "cormorant-figtree": p(s("Cormorant Garamond", [500, 600, 700]), FIGTREE, "editorial", "cinematic"),
  "youngserif-onest": p(s("Young Serif", [400]), g("Onest"), "warm"),
  "sourceserif-inter": p(s("Source Serif 4"), INTER, "editorial", "minimal"),
  "clash-satoshi": p(f("Clash Display"), SATOSHI, "bold", "cinematic", "playful"),
  "clash-general": p(f("Clash Display"), GENERAL, "bold", "technical"),
  satoshi: p(SATOSHI, SATOSHI, "minimal", "technical", "playful"),
  "general-sans": p(GENERAL, GENERAL, "minimal", "editorial", "technical"),
  "cabinet-switzer": p(f("Cabinet Grotesk", [500, 700, 800]), SWITZER, "bold", "playful", "editorial"),
  "switzer": p(SWITZER, SWITZER, "minimal", "technical"),
  "zodiak-switzer": p(f("Zodiak", [400, 700], "serif"), SWITZER, "editorial", "cinematic", "warm"),
} satisfies Record<string, PairingDef>;

export type RuntimeFontPairingId = keyof typeof RUNTIME_PAIRINGS;
export const RUNTIME_PAIRING_IDS = Object.keys(RUNTIME_PAIRINGS) as RuntimeFontPairingId[];

export const isRuntimePairing = (id: string | undefined): id is RuntimeFontPairingId =>
  !!id && Object.prototype.hasOwnProperty.call(RUNTIME_PAIRINGS, id);

/** CSS font-family list with a safe fallback while the web font is loading or blocked. */
export const fontStack = (family: Family) =>
  `"${family.name}", var(--font-inter), ${family.kind === "serif" ? "ui-serif, Georgia, serif" : "ui-sans-serif, system-ui, sans-serif"}`;

/** Heading weight and tracking that suit the face, so no pairing ends up heavy or cramped. */
export function headingTune(family: Family): { weight: number; track: string } {
  const max = Math.max(...family.weights);
  const want = family.kind === "serif" ? 500 : 600;
  const weight = family.weights.reduce((best, w) => (Math.abs(w - want) < Math.abs(best - want) ? w : best), max);
  return { weight, track: family.kind === "serif" ? "-0.008em" : "-0.022em" };
}

/** Stylesheet URLs for one pairing (at most one per provider). */
export function fontHrefs(id: RuntimeFontPairingId): string[] {
  const { display, body } = RUNTIME_PAIRINGS[id];
  const families = display.name === body.name ? [body] : [display, body];
  const google = families.filter((x) => x.source === "google");
  const share = families.filter((x) => x.source === "fontshare");
  const hrefs: string[] = [];
  if (google.length) {
    const q = google.map((x) => `family=${x.name.replace(/ /g, "+")}:wght@${x.weights.join(";")}`).join("&");
    hrefs.push(`https://fonts.googleapis.com/css2?${q}&display=swap`);
  }
  if (share.length) {
    const q = share.map((x) => `f[]=${x.name.toLowerCase().replace(/ /g, "-")}@${x.weights.join(",")}`).join("&");
    hrefs.push(`https://api.fontshare.com/v2/css?${q}&display=swap`);
  }
  return hrefs;
}
