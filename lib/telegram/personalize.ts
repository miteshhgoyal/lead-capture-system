/**
 * Makes a company broadcast read as if the partner wrote it in their own channel.
 * Runs before the AI rewrite (so the model starts from the partner's name) and again after
 * it (in case the model put an admin name back). Pure, so it is unit-tested.
 *
 * Placeholders the admin can use in a message:
 *   {name} / {partner_name}  the partner's name
 *   {link} / {page_link}     the partner's landing page (https://site/slug)
 *   {telegram}               the partner's landing-page Telegram link
 * And every name in Settings → "Names to replace" (plus the default mentor / brand name)
 * is swapped for the partner's name wherever it appears.
 */

export interface PersonalizeTarget {
  name: string;
  slug: string;
  telegramLink?: string | null;
}

export interface PersonalizeOptions {
  /** Admin-side names to replace with the partner's name (case-insensitive, whole words). */
  senderNames: string[];
  /** Absolute site origin for {link}, e.g. https://freecourselink.com */
  siteUrl?: string;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Matches `name` only when it is not glued to other letters/digits (works for non-Latin names too). */
function wordRe(name: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(name)}(?![\\p{L}\\p{N}_])`, "giu");
}

export function cleanSenderNames(names: (string | null | undefined)[], partnerName: string): string[] {
  const own = partnerName.trim().toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of names) {
    const v = String(n ?? "").trim();
    const k = v.toLowerCase();
    if (v.length < 2 || k === own || seen.has(k)) continue;
    // A sender name that is part of the partner's own name would replace it inside itself.
    if (own.includes(k)) continue;
    seen.add(k);
    out.push(v);
  }
  // Longest first, so "OneStock Trading Academy" wins over "OneStock".
  return out.sort((a, b) => b.length - a.length);
}

/** Only swaps admin names for the partner's name (used after the rewrite too). */
export function replaceSenderNames(text: string, partnerName: string, senderNames: string[]): string {
  let out = text;
  for (const n of cleanSenderNames(senderNames, partnerName)) out = out.replace(wordRe(n), partnerName);
  return out;
}

export function personalize(text: string, partner: PersonalizeTarget, opts: PersonalizeOptions): string {
  const site = (opts.siteUrl ?? "").replace(/\/+$/, "");
  const pageLink = site ? `${site}/${partner.slug}` : `/${partner.slug}`;
  let out = text
    .replace(/\{\{?\s*(?:partner_name|name)\s*\}?\}/gi, partner.name)
    .replace(/\{\{?\s*(?:page_link|link)\s*\}?\}/gi, pageLink)
    .replace(/\{\{?\s*telegram\s*\}?\}/gi, partner.telegramLink?.trim() || pageLink);
  out = replaceSenderNames(out, partner.name, opts.senderNames);
  return out;
}
