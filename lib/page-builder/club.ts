/**
 * The "club" partner page: one private gold-trading room, always free.
 *
 *   hero · stats · The Edge · The Room · Why Join · Voices · urgency strip · Manifesto · final CTA · footer
 *
 * The structure is fixed; what changes per partner is their name, logo, colour and which wording the
 * seed picks, so no two pages read exactly alike and "Shuffle page" still gives a new version.
 *
 * Text between *asterisks* in a title is set in the accent serif italic.
 * {{brand}} and {{partnerName}} are filled from the partner at render time (see resolve.ts).
 *
 * Testimonials are never written here: "Voices" shows only the partner's own.
 */
import { CLUB_TEMPLATE_ID } from "../page-style";
import { mulberry32, pick, randomSeed, type Rng } from "./prng";
import { generatePartnerPage, type GenerateOptions, type GenerateSubject } from "./generate";
import {
  SECTION_KEYS,
  variantId,
  type ContentConfig,
  type FeatureItem,
  type LayoutConfig,
  type PartnerPageConfig,
  type SectionKey,
} from "./types";

export { CLUB_TEMPLATE_ID };

/** Copy that has no slot in the shared section shapes. Stored as `contentConfig.club`. */
export interface ClubExtras {
  status: string;
  nav: { edge: string; room: string; why: string; voices: string; manifesto: string };
  heroSecondary: string;
  heroNote: string;
  form: { badge: string; title: string; subtitle: string; button: string; phoneHint: string; successBadge: string; successText: string; trust: string };
  desk: { kicker: string; title: string; instrument: string; signal: string; session: string };
  room: { name: string; tag: string; description: string; priceCaption: string; sessions: string; markets: string };
  urgency: { lead: string; line: string; next: string };
  footerNote: string;
}

export const CLUB_SECTION_ORDER: readonly SectionKey[] = [
  "navbar",
  "hero",
  "stats",
  "features",
  "offer",
  "audience",
  "testimonials",
  "steps",
  "cta",
  "footer",
];

const HERO = [
  {
    headline: "Trade gold with *a sharper edge.*",
    subheadline:
      "A private Telegram room for XAU/USD. A clear bias every day, the levels that matter and live sessions where every call comes with its reasoning.",
  },
  {
    headline: "Read gold *before it moves.*",
    subheadline:
      "Join {{partnerName}}'s private room for a daily gold plan: direction, key levels and live trade sessions, explained step by step.",
  },
  {
    headline: "One market. *A plan every morning.*",
    subheadline:
      "Stop guessing on gold. Get the day's bias, mapped levels and live sessions in one Telegram room, with the why behind each setup.",
  },
];

const EDGE: { subtitle: string; items: FeatureItem[] }[] = [
  {
    subtitle: "Eight services, all included, delivered on a daily rhythm.",
    items: [
      { icon: "chart", title: "Daily Market Analysis", body: "The day's setup laid out clearly, before the session opens." },
      { icon: "trend", title: "Market Bias", body: "Bullish, bearish or sideways: one daily view, with the reasoning written out." },
      { icon: "calendar", title: "Major Event News", body: "Only the releases that actually move gold, explained in plain words." },
      { icon: "target", title: "Daily VIP Trades", body: "Planned setups with entry, target and stop-loss, and why each one exists." },
      { icon: "zap", title: "6+ Business Exposure", body: "Look beyond the charts with practical exposure to more than six income businesses." },
      { icon: "message", title: "24/7 Support", body: "Questions get answered any hour, every day of the week." },
      { icon: "users", title: "Weekend Live Talks", body: "Saturday and Sunday sessions on strategy, psychology and open Q&A." },
      { icon: "video", title: "Live Trade Sessions", body: "Watch trades get planned and managed in real time." },
    ],
  },
  {
    subtitle: "Everything a structured trading day needs, in one place.",
    items: [
      { icon: "chart", title: "Morning Analysis", body: "Start each day knowing what gold did, and what it may test next." },
      { icon: "trend", title: "Directional Bias", body: "A single clear lean for the day, so you stop flipping between sides." },
      { icon: "calendar", title: "Event Watch", body: "The data and central-bank moments to respect, flagged in advance." },
      { icon: "target", title: "VIP Trade Plans", body: "Entry, target and stop-loss shared together, never a bare signal." },
      { icon: "zap", title: "6+ Business Exposure", body: "See how more than six income businesses work, alongside your trading." },
      { icon: "message", title: "Round-the-clock Desk", body: "A support desk that replies 24/7, so no doubt waits for Monday." },
      { icon: "users", title: "Sat and Sun Talks", body: "Slow the week down: strategy, mindset and your questions, live." },
      { icon: "video", title: "Sessions in Real Time", body: "Follow the decision making while the market is still moving." },
    ],
  },
  {
    subtitle: "Eight things you get from day one, at no cost.",
    items: [
      { icon: "chart", title: "Daily Chart Breakdown", body: "Structure, levels and scenarios for the session ahead." },
      { icon: "trend", title: "Bias of the Day", body: "Know which side the desk favours, and what would change that." },
      { icon: "calendar", title: "News That Matters", body: "A short filter of the headlines that shift gold, minus the noise." },
      { icon: "target", title: "Planned VIP Setups", body: "Every setup arrives with its invalidation level and reasoning." },
      { icon: "zap", title: "6+ Business Exposure", body: "Practical insight into more than six ways of building income." },
      { icon: "message", title: "Always-on Support", body: "Message the team at any time of day, any day." },
      { icon: "users", title: "Weekend Sessions", body: "Live Saturday and Sunday talks to review, learn and ask." },
      { icon: "video", title: "Live Desk", body: "Trades planned, taken and managed where you can see them." },
    ],
  },
];

const ROOM = [
  {
    title: "One room. *Full focus.*",
    subtitle: "No jumping between markets. One free membership, one room, one asset studied properly.",
    description: "XAU/USD and MCX gold: daily bias, levels and live sessions in a single private room.",
    items: ["XAU/USD levels for the London and New York sessions", "MCX gold mapped to Indian market hours", "Dollar index and interest-rate links, made simple"],
  },
  {
    title: "Just gold. *Done properly.*",
    subtitle: "Depth beats breadth. Every level, alert and session in this room is about one market.",
    description: "Global and MCX gold in one private room, with a plan for each trading day.",
    items: ["Session levels for London and New York", "MCX gold levels timed for India", "How the dollar and rates push gold around"],
  },
  {
    title: "A single desk. *A single asset.*",
    subtitle: "You will not find fifty channels here. One room, one market, one routine.",
    description: "A focused gold room covering XAU/USD and MCX, from the morning map to the live trade.",
    items: ["XAU/USD key zones, updated every trading day", "MCX gold view for Indian hours", "Dollar index and yields, read together with gold"],
  },
];

const FIT = [
  {
    subtitle: "Honestly, this room is not for everyone. Check where you stand before you join.",
    fit: [
      "You would rather master one market than sample ten",
      "You want bias, levels and events in front of you before you trade",
      "You care why a call was made, not only what it was",
      "You can give a steady routine a full 30 days",
    ],
    notFit: [
      "You are looking for guaranteed returns, which no honest desk can offer",
      "You want oversized, lottery-style bets",
      "You prefer chasing tips to building a process you can repeat",
      "You will not follow risk rules on every trade",
    ],
  },
  {
    subtitle: "A straight answer, so nobody joins with the wrong idea.",
    fit: [
      "You want to get good at gold specifically",
      "You like having a written plan before the market opens",
      "You want to understand each setup well enough to judge it",
      "You are ready to show up consistently, not just on big days",
    ],
    notFit: [
      "You expect every trade to win",
      "You want to double an account in a week",
      "You only want signals to copy without reading the reason",
      "Stop-losses feel optional to you",
    ],
  },
];

const VOICES = [
  { title: "The room speaks *for itself.*", subtitle: "Notes from people building a calmer, more deliberate trading routine." },
  { title: "In their *own words.*", subtitle: "What members say about trading with a plan." },
];

const MANIFESTO = [
  {
    title: "Why most traders struggle. *How we work differently.*",
    items: [
      { title: "Emotion runs the trade", body: "Fear buys tops and greed refuses to exit. With nothing written down, each tick forces a fresh reaction, and those get expensive." },
      { title: "Preparation is the edge", body: "Direction, events and positioning are not secrets. They are homework, and in this room the homework lands before the market moves." },
      { title: "One market, full attention", body: "Watching everything means knowing nothing well. Members study gold, and go deep." },
      { title: "Routine adds up", body: "Daily sessions, weekend reviews and a desk that replies. Showing up is the habit the whole room is built around." },
    ],
  },
  {
    title: "Most traders react. *We prepare.*",
    items: [
      { title: "No plan, no anchor", body: "Without levels decided in advance, a fast candle feels like an instruction. It rarely is a good one." },
      { title: "The work comes first", body: "Bias and key zones are set before the session, so decisions are made with a clear head." },
      { title: "Depth over variety", body: "Gold has its own rhythm. Learning one rhythm well beats half-learning many." },
      { title: "Consistency compounds", body: "Small, repeated reviews teach more than one lucky trade ever will." },
    ],
  },
  {
    title: "The problem is rarely the chart. *It is the process.*",
    items: [
      { title: "Impulse beats intention", body: "A tip in one chat and a rumour in another, and the position is open before the thinking starts." },
      { title: "Plan before price", body: "Every session opens with a map: where to act, where to wait and where the idea is wrong." },
      { title: "A single focus", body: "One asset, studied daily, until its behaviour stops surprising you." },
      { title: "Discipline is built together", body: "A room that reviews, questions and returns tomorrow makes the routine easier to keep." },
    ],
  },
];

const CTA = [
  { title: "Start today. *It is free.*", body: "Fill the short form and step into the room." },
  { title: "Your seat in the room *costs nothing.*", body: "One form, no payment, no card. Join and follow the next session." },
  { title: "Trade tomorrow *with a plan.*", body: "Join {{partnerName}}'s room free and get the next daily bias." },
];

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function extras(rng: Rng, room: (typeof ROOM)[number]): ClubExtras {
  return {
    status: pick(rng, ["Rooms Open", "Room Open", "Now Joining"]),
    nav: { edge: "The Edge", room: "The Room", why: "Why Join", voices: "Voices", manifesto: "Manifesto" },
    heroSecondary: "See what's inside",
    heroNote: "Free to join · no card needed",
    form: {
      badge: "Private trading community",
      title: pick(rng, ["Join the room, free", "Get your free access", "Claim your free place"]),
      subtitle: "Fill the short form. Your Telegram link appears right after.",
      button: "Join the room · Free",
      phoneHint: "(for room updates)",
      successBadge: "YOU ARE IN",
      successText: "Your details are saved. Join the room below to get the next daily bias and session alerts.",
      trust: "Free to join · no card needed",
    },
    desk: { kicker: "Market Desk", title: "A clearer view of the market", instrument: "Gold · US Dollar", signal: "BUY · XAU/USD", session: "Live session" },
    room: {
      name: "{{brand}} Gold Room",
      tag: "Global Gold",
      description: room.description,
      priceCaption: "Free to join",
      sessions: "London + NY sessions · daily levels",
      markets: "XAU/USD · MCX · COMEX",
    },
    urgency: {
      lead: "Small rooms",
      line: "Seats are limited per room, so quality stays high",
      next: "When a room fills, new members wait for the next window",
    },
    footerNote: "Trade with a plan. Manage your risk.",
  };
}

/** A new club page. Same seed in, same page out. */
export function generateClubPage(_partner: GenerateSubject = {}, options: { seed?: number } = {}): PartnerPageConfig {
  const seed = options.seed ?? randomSeed();
  const rng = mulberry32(seed);
  // The original page supplies the sections the club page does not draw, so every saved page stays complete.
  const base = generatePartnerPage({}, { legacy: true, seed });

  const hero = pick(rng, HERO);
  const edge = pick(rng, EDGE);
  const room = pick(rng, ROOM);
  const fit = pick(rng, FIT);
  const voices = pick(rng, VOICES);
  const manifesto = pick(rng, MANIFESTO);
  const cta = pick(rng, CTA);
  const id = (k: string) => `club_${k}`;

  const contentConfig: ContentConfig & { club: ClubExtras & { id: string } } = {
    ...base.contentConfig,
    meta: {
      id: id("meta"),
      title: "{{brand}} | Free Private Gold Trading Room",
      description: "Daily XAU/USD bias, key levels and live trade sessions with {{partnerName}}. Free to join.",
    },
    navbar: {
      id: id("navbar"),
      ctaLabel: "Join · Free",
      links: { features: "The Edge", offer: "The Room", mentor: "Why Join", testimonials: "Voices", steps: "Manifesto", faq: "FAQ" },
    },
    hero: {
      id: id("hero"),
      badge: "Private Trading Community",
      headline: hero.headline,
      subheadline: hero.subheadline,
      mobileCta: "Join the room · Free",
      highlights: [],
    },
    stats: {
      id: id("stats"),
      items: [
        { text: "Daily", label: "Bias and key levels" },
        { text: "Live", label: "Trade sessions" },
        { text: "24/7", label: "Trader desk" },
        { text: "Free", label: "To join" },
      ],
    },
    features: { id: id("features"), eyebrow: "The Edge", title: "What you get *inside the room*", subtitle: edge.subtitle, items: clone(edge.items) },
    offer: {
      id: id("offer"),
      eyebrow: "The Room",
      title: room.title,
      subtitle: room.subtitle,
      priceLabel: "Free",
      priceNote: "No card needed",
      items: [...room.items],
      ctaLabel: "Join the room · Free",
    },
    audience: {
      id: id("audience"),
      eyebrow: "The Fit",
      title: "Why should *you join?*",
      subtitle: fit.subtitle,
      fitLabel: "This room is for you if",
      notFitLabel: "It is not for you if",
      fit: [...fit.fit],
      notFit: [...fit.notFit],
    },
    testimonials: { id: id("testimonials"), eyebrow: "Voices", title: voices.title, subtitle: voices.subtitle },
    steps: {
      id: id("steps"),
      eyebrow: "The Manifesto",
      title: manifesto.title,
      subtitle: "No profit promises and no hype. Daily structure, and a room that shows up.",
      items: clone(manifesto.items),
    },
    cta: { id: id("cta"), eyebrow: "Ready when you are", title: cta.title, body: cta.body, button: "Join {{brand}} · Free" },
    footer: { id: id("footer"), tagline: "Private gold trading room" },
    club: { id: id("club"), ...extras(rng, room) },
  };

  return {
    seed,
    layoutConfig: Object.fromEntries(SECTION_KEYS.map((k) => [k, variantId(k, 1)])) as LayoutConfig,
    contentConfig,
    themeConfig: { ...base.themeConfig, templateId: CLUB_TEMPLATE_ID, archetype: "webinar", niche: "trading", backdrop: "blobs" },
    sectionOrder: [...CLUB_SECTION_ORDER],
    archetype: "webinar",
    templateId: CLUB_TEMPLATE_ID,
  };
}

export const isClubPage = (page: { themeConfig?: { templateId?: string } | null }): boolean =>
  page.themeConfig?.templateId === CLUB_TEMPLATE_ID;

export const clubExtrasOf = (content: ContentConfig): ClubExtras => (content as ContentConfig & { club: ClubExtras }).club;

/**
 * What every new or shuffled partner page is. Only a request for a different kind of business
 * (another archetype, or a specific Pro style) still goes to the randomised layout library.
 */
export function generateLandingPage(partner: GenerateSubject = {}, options: GenerateOptions = {}): PartnerPageConfig {
  const archetype = options.archetype ?? options.brief?.archetype ?? "webinar";
  if (archetype !== "webinar" || options.styleId) return generatePartnerPage(partner, { ...options, pro: true });
  return generateClubPage(partner, { seed: options.seed });
}
