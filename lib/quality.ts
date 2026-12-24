/** Traffic quality score. Pure, shared by the API and the page that explains it. */
export interface QualityInput {
  /** Percent of new members still there after 7 days. */
  retention7: number | null;
  /** Average views per post ÷ followers, percent. */
  viewRate: number | null;
  /** Reactions ÷ views, percent. */
  reactionRate: number | null;
  /** Unique link clicks ÷ followers, percent. */
  clickRate: number | null;
  /** Registrations ÷ unique link clicks, percent. */
  signupRate: number | null;
}
/** full: the value that earns all points. */
export const QUALITY_PARTS: { key: keyof QualityInput; label: string; how: string; weight: number; full: number }[] = [
  { key: "retention7", label: "7-day retention", how: "new members still in the channel after 7 days", weight: 30, full: 100 },
  { key: "viewRate", label: "Views per follower", how: "average views per post ÷ followers", weight: 25, full: 50 },
  { key: "signupRate", label: "Sign-up rate", how: "registrations from tracked links ÷ unique link clicks", weight: 20, full: 20 },
  { key: "reactionRate", label: "Reaction rate", how: "reactions ÷ views", weight: 15, full: 5 },
  { key: "clickRate", label: "Click rate", how: "unique link clicks ÷ followers", weight: 10, full: 5 },
];
export const MIN_PARTS = 3;
export const QUALITY_FORMULA =
  `Each part earns up to its points: ${QUALITY_PARTS.map((p) => `${p.label} ${p.weight} (full at ${p.full}%)`).join(", ")}. ` +
  `Score = points earned ÷ points possible × 100. Parts without data are left out, and at least ${MIN_PARTS} parts are needed for a score.`;

export interface Quality {
  score: number | null;
  /** Parts with data. */
  used: number;
  parts: { key: keyof QualityInput; value: number | null; points: number | null; weight: number }[];
}
export function qualityScore(q: QualityInput): Quality {
  const parts = QUALITY_PARTS.map((p) => {
    const v = q[p.key];
    return { key: p.key, value: v, weight: p.weight, points: v === null ? null : Math.round(p.weight * Math.min(1, Math.max(0, v / p.full)) * 10) / 10 };
  });
  const have = parts.filter((p) => p.points !== null);
  const possible = have.reduce((n, p) => n + p.weight, 0);
  return { used: have.length, parts, score: have.length < MIN_PARTS ? null : Math.round((have.reduce((n, p) => n + p.points!, 0) / possible) * 100) };
}
