/**
 * "Promote Broker": the prebuilt templates, and how each channel's Bynix link survives the AI rewrite.
 * Pure (no server imports): used by the compose screen, the deliveries and the tests.
 */

export const BROKER_PLACEHOLDER = "{broker_link}";
const PLACEHOLDER = /\{\{?\s*broker_link\s*\}?\}/i;
export const hasBrokerPlaceholder = (text: string): boolean => PLACEHOLDER.test(text);

export const BROKER_TEMPLATES: readonly { id: string; label: string; text: string }[] = [
  {
    id: "recommend",
    label: "Recommendation",
    text: `Friends, a few of you asked which broker to use for gold.

For this room we go with Bynix. If you want to follow the levels on the same platform, open your account here (referral link):
{broker_link}

Stuck on any step? Message me and I will help you set it up.

⚠️ Trading involves risk. Start small and never trade money you cannot afford to lose.`,
  },
  {
    id: "before-session",
    label: "Before the session",
    text: `Quick one before the next session 👇

Keep your trading account ready so you are not setting things up while gold is moving. You can open a Bynix account here (referral link):
{broker_link}

Already have it? Reply "done" so I know.

⚠️ Trading involves risk. No profit is guaranteed.`,
  },
  {
    id: "new-members",
    label: "For new members",
    text: `Welcome to everyone who joined recently 🙌

Step 1 is simple: open your Bynix account with this referral link.
{broker_link}

Step 2: learn the levels for a few days before you put real money in.

⚠️ Trading involves risk. Trade only with money you can afford to lose.`,
  },
];

/** One per channel, in turn, so neighbouring channels never get the same shape of message. */
const VARIATIONS = [
  "Open with a friendly greeting",
  "Open with a question to the members",
  "Keep it short and punchy",
  "Tell it like a quick personal note",
  "Open by mentioning the next trading session",
  "Use a calm, matter-of-fact tone",
  "Open with a helpful tip, then get to the point",
  "Write it in short separate lines",
  "Sound like a reply to members who asked",
  "Close by inviting members to ask for help",
  "Use at most one emoji",
  "Use a few natural emojis",
];

export function variationNote(index: number): string {
  return `${VARIATIONS[Math.abs(index) % VARIATIONS.length]}. Sound like a real person posting in their own channel, not an advert. Keep the risk warning and keep [[BROKER_LINK]] exactly as written.`;
}

const TOKEN = "[[BROKER_LINK]]";
const TOKEN_RE = /\[{1,2}\s*BROKER[_ ]?LINK\s*\]{1,2}/gi;
const URL_RE = /(?:https?:\/\/|www\.|t\.me\/)[^\s<>()[\]]+/gi;
const bare = (url: string) => url.replace(/[.,!?;:'"*_।]+$/u, "");

/** Puts one channel's link where the template asks for it, or at the end if the placeholder was removed. */
export function insertLink(text: string, block: string): string {
  return hasBrokerPlaceholder(text)
    ? text.replace(new RegExp(PLACEHOLDER.source, "gi"), () => block)
    : `${text.trimEnd()}\n\n${block}`;
}

/** Hides the link from the model, so it cannot shorten, translate or "fix" it. */
export const maskLink = (text: string, block: string): string => text.split(block).join(TOKEN);

/**
 * After the rewrite: links the model made up are dropped and the real one goes back exactly once.
 * `masked` is what the model was given; links already in it are kept.
 */
export function restoreLink(rewritten: string, block: string, masked: string): string {
  const allowed = new Set((masked.match(URL_RE) ?? []).map(bare));
  const clean = rewritten.replace(URL_RE, (url) => (allowed.has(bare(url)) ? url : ""));
  let placed = false;
  const out = clean.replace(TOKEN_RE, () => {
    if (placed) return "";
    placed = true;
    return block;
  });
  return (placed ? out : `${out.trimEnd()}\n\n${block}`).replace(/\n{3,}/g, "\n\n").trim();
}
