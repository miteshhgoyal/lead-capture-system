import type { Archetype } from "./types";

/**
 * Phrases that belong ONLY to the trading/webinar domain or leak internal/placeholder text.
 * Used by unit tests, scripts/verify-generator.ts, and scripts/verify-render.mjs.
 */
export const WEBINAR_TRADING_BANNED: readonly RegExp[] = [
  /Capital Range/i,
  /WhatsApp Number/i,
  /for Zoom link/i,
  /Reserve Your Free Seat/i,
  /Reserve Free Pass/i,
  /Free Live Session/i,
  /Live Masterclass/i,
  /Free VIP Pass/i,
  /Live Zoom Walkthrough/i,
  /Open Q&A Session/i,
  /Get Free Pass/i,
  /Open Mentor Q&A/i,
  /ADMIT ONE\s*·\s*LIVE CLASS/i,
  /Live Chart Breakdown/i,
  /Zero Fake Signals/i,
  /Guessing entries/i,
  /PRICE ACTION/i,
  /Market Structure/i,
  /Position Sizing/i,
  /Clean Chart Framework/i,
  /Read Market Structure/i,
  /RISK RULE/i,
  /LIVE ZOOM/i,
  /SYLLABUS BALANCE/i,
  /SESSION PACING/i,
  /Liquidity Sweeps/i,
  /Stop Placement/i,
  /Trading involves risk/i,
  /Trading financial instruments/i,
  /Stock Market/i,
  /Intraday/i,
  /Swing Trading/i,
  /60,000\+ Enrolled Students/i,
];

export const UNIVERSAL_BANNED: readonly RegExp[] = [
  /\[DOM::H1\]/,
  /\blorem ipsum\b/i,
  /\bplaceholder text\b/i,
  /\bTBD\b/,
  />\s*undefined\s*</i,
];

/** Returns every matched banned pattern string found anywhere inside `text` for `archetype`. */
export function lintCopyText(text: string, archetype: Archetype): string[] {
  const hits: string[] = [];
  for (const rx of UNIVERSAL_BANNED) {
    if (rx.test(text)) hits.push(rx.source);
  }
  if (archetype !== "webinar") {
    for (const rx of WEBINAR_TRADING_BANNED) {
      if (rx.test(text)) hits.push(rx.source);
    }
  }
  return hits;
}

/** Recursively walks a ContentConfig / plain object and collects all copy-lint hits. */
export function lintContentObject(value: unknown, archetype: Archetype): { path: string; match: string; sample: string }[] {
  const results: { path: string; match: string; sample: string }[] = [];

  const walk = (node: unknown, path: string) => {
    if (typeof node === "string") {
      for (const match of lintCopyText(node, archetype)) {
        results.push({ path, match, sample: node.slice(0, 120) });
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${path}[${idx}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === "id" || k === "icon") continue;
        walk(v, path ? `${path}.${k}` : k);
      }
    }
  };

  walk(value, "");
  return results;
}
