import { getLuminance, getReadableTextColor, hexToHsl, hslToHex } from "../theme-utils";

export type ContrastMode = "light" | "dark";

const LIGHT_BG = "#ffffff";
const LIGHT_CARD = "#ffffff";
const LIGHT_ALT = "#f5f6fb";
const DARK_BG = "#05060d";
const DARK_CARD = "#0f1120";
const DARK_ALT = "#0a0b16";

/** WCAG 2.1 contrast ratio between two hex colors. */
export function contrastRatio(hexA: string, hexB: string): number {
  const la = getLuminance(hexA);
  const lb = getLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Adjusts lightness of `hex` while preserving its hue/saturation until it meets `minRatio`
 * against all target backgrounds. Moves darker in light mode and lighter in dark mode.
 */
export function ensureContrastAgainst(
  hex: string,
  backgrounds: readonly string[],
  minRatio: number,
  preferDirection: "darker" | "lighter"
): string {
  const meetsAll = (candidate: string) => backgrounds.every((bg) => contrastRatio(candidate, bg) >= minRatio);
  if (meetsAll(hex)) return hex;

  const { h, s, l } = hexToHsl(hex);
  const step = preferDirection === "darker" ? -0.03 : 0.03;

  // First sweep in preferred direction
  for (let i = 1; i <= 34; i++) {
    const nextL = clamp(l + step * i, 0.04, 0.96);
    const candidate = hslToHex(h, s, nextL);
    if (meetsAll(candidate)) return candidate;
  }

  // Fallback sweep in opposite direction (e.g. near-black on dark bg)
  for (let i = 1; i <= 34; i++) {
    const nextL = clamp(l - step * i, 0.04, 0.96);
    const candidate = hslToHex(h, s, nextL);
    if (meetsAll(candidate)) return candidate;
  }

  return preferDirection === "darker" ? "#0b0b1a" : "#e2e8f0";
}

export interface AccessibleBrandTokens {
  /** UI fill accent (>= 3:1 against page/card backgrounds). */
  accentUi: string;
  /** Readable text color placed on top of `accentUi` (>= 4.5:1). */
  accentInk: "#ffffff" | "#0b0b1a";
  /** Text-safe accent color for links/labels on surface (>= 4.5:1). */
  accentText: string;
  /** Secondary gradient partner derived within hue family. */
  accent2: string;
}

/**
 * Derives contrast-guaranteed accent tokens from any partner `primaryColor` (including
 * extremes like pale yellow #fef08a or near-black #0a0a0a) for a given mode.
 */
export function deriveAccessibleTokens(
  primaryColor: string,
  mode: ContrastMode,
  hueShift = 8,
  lightShift = 0.08
): AccessibleBrandTokens {
  const bgs = mode === "light" ? [LIGHT_BG, LIGHT_CARD, LIGHT_ALT] : [DARK_BG, DARK_CARD, DARK_ALT];
  const dir = mode === "light" ? "darker" : "lighter";

  const accentUi = ensureContrastAgainst(primaryColor, bgs, 3.0, dir);
  // Require 5.2:1 against solid surface so subtle bg-accent/10 pill tints still maintain >= 4.5:1
  const accentText = ensureContrastAgainst(primaryColor, bgs, 5.2, dir);

  // Pick readable ink on accentUi, enforcing >= 4.5:1
  let accentInk = getReadableTextColor(accentUi);
  if (contrastRatio(accentInk, accentUi) < 4.5) {
    const whiteRatio = contrastRatio("#ffffff", accentUi);
    const darkRatio = contrastRatio("#0b0b1a", accentUi);
    accentInk = whiteRatio >= darkRatio ? "#ffffff" : "#0b0b1a";
  }

  const { h, s, l } = hexToHsl(accentUi);
  const shift = l + lightShift > 0.88 || l + lightShift < 0.12 ? -lightShift : lightShift;
  let accent2 = hslToHex(h + hueShift, clamp(s, 0.08, 0.95), clamp(l + shift, 0.12, 0.88));
  if (contrastRatio(accentInk, accent2) < 3.0) {
    accent2 = ensureContrastAgainst(accent2, [accentInk], 3.5, l > 0.5 ? "darker" : "lighter");
  }

  return { accentUi, accentInk, accentText, accent2 };
}
