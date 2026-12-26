/**
 * Copy for the later section kinds. Same rules as the other pools: factual, no invented counts,
 * no promises about results. Webinar copy is about the trading class; each other archetype has its own.
 */
import type { Archetype, IconKey, NicheTag, SectionContentMap, ExtraSectionKey } from "./types";

type Extras = { [K in ExtraSectionKey]: SectionContentMap[K] };

type O = [IconKey, string, string];
type R = [string, string, string];

function build(d: {
  topics: [string, string[]];
  audience: [string, string, string[], string[]];
  outcomes: [string, string, O[]];
  compare: [string, string, string, string, R[]];
  agenda: [string, string, R[]];
}): Extras {
  return {
    topics: { title: d.topics[0], items: d.topics[1] },
    audience: {
      eyebrow: "WHO IT IS FOR",
      title: d.audience[0],
      subtitle: d.audience[1],
      fitLabel: "A good fit if",
      notFitLabel: "Not for you if",
      fit: d.audience[2],
      notFit: d.audience[3],
    },
    outcomes: {
      eyebrow: "TAKEAWAYS",
      title: d.outcomes[0],
      subtitle: d.outcomes[1],
      items: d.outcomes[2].map(([icon, title, body]) => ({ icon, title, body })),
    },
    compare: {
      eyebrow: "BEFORE AND AFTER",
      title: d.compare[0],
      subtitle: d.compare[1],
      beforeLabel: d.compare[2],
      afterLabel: d.compare[3],
      rows: d.compare[4].map(([topic, before, after]) => ({ topic, before, after })),
    },
    agenda: {
      eyebrow: "AGENDA",
      title: d.agenda[0],
      subtitle: d.agenda[1],
      items: d.agenda[2].map(([label, title, body]) => ({ label, title, body })),
    },
  };
}

const trading = build({
  topics: ["Inside the room", ["XAU/USD", "MCX gold", "Daily bias", "Key levels", "Live sessions", "Event news", "Weekend talks", "24/7 support"]],
  audience: [
    "Why Should You Join?",
    "Honestly, this room is not for everyone. Check where you stand first.",
    ["You would rather master one market than sample ten", "You want bias, levels and events before you trade", "You care why a call was made, not only what it was", "You can give a steady routine a full 30 days"],
    ["You are looking for guaranteed returns", "You want oversized, lottery style bets", "You prefer chasing tips to building a process", "You will not follow risk rules on every trade"],
  ],
  outcomes: [
    "What You Get",
    "Included for every member, free.",
    [
      ["calendar", "Major event news", "Only the releases that actually move gold."],
      ["target", "Daily VIP trades", "Entry, target and stop-loss shared together."],
      ["video", "Live trade sessions", "Follow the decisions while the market moves."],
      ["message", "24/7 support", "Questions answered any hour, any day."],
      ["users", "Weekend live talks", "Saturday and Sunday strategy and Q&A."],
      ["zap", "6+ business exposure", "Practical insight into more than six income businesses."],
    ],
  ],
  compare: [
    "Why Most Traders Struggle",
    "And how the room works differently.",
    "Trading alone",
    "Inside the room",
    [
      ["Emotion", "Fear and greed drive each click", "Levels are decided before the session"],
      ["Preparation", "Reacting to whatever moves", "Bias and events read in advance"],
      ["Focus", "Ten markets, none known well", "One market, studied daily"],
      ["Routine", "Practice only after a loss", "Daily sessions and weekend reviews"],
    ],
  ],
  agenda: [
    "A Day In The Room",
    "The rhythm members follow.",
    [
      ["Morning", "Read the plan", "Analysis and the bias of the day."],
      ["Before the session", "Mark the levels", "Key zones and any major news."],
      ["Live", "Trade session", "Setups planned and managed in real time."],
      ["Weekend", "Live talks", "Review the week and ask anything."],
    ],
  ],
});

const devTool = build({
  topics: ["What it covers", ["Local setup", "Incremental builds", "Watch mode", "Config files", "CI usage", "Caching", "Error output", "Upgrades"]],
  audience: [
    "Where It Fits",
    "Check this against how your team works today.",
    ["You wait on builds many times a day", "You prefer tools configured in plain files", "You want the same result locally and in CI", "You read error output rather than retrying"],
    ["You need a hosted visual builder", "Your project has no build step", "You cannot run a command line tool", "You are not able to change the current pipeline"],
  ],
  outcomes: [
    "What You Get",
    "The parts you work with every day.",
    [
      ["zap", "Incremental runs", "Only the files that changed are processed again."],
      ["target", "Readable errors", "Each message points to the file and line to fix."],
      ["lock", "Local by default", "Your source stays on your machine."],
      ["book", "Plain config", "One file you can review in a pull request."],
      ["clock", "Watch mode", "Rebuilds as you save."],
      ["shield", "Repeatable output", "The same inputs give the same files."],
    ],
  ],
  compare: [
    "What Changes",
    "The everyday difference in the loop.",
    "Before",
    "After",
    [
      ["Rebuilds", "Everything, every time", "Only what changed"],
      ["Setup", "Steps kept in people's heads", "One committed config file"],
      ["Failures", "Long stack traces", "A file and a line"],
      ["CI", "Behaves differently from laptops", "Runs the same command"],
    ],
  ],
  agenda: [
    "Getting Started",
    "From an empty folder to a checked build.",
    [
      ["Step 1", "Install", "Add the tool to the project."],
      ["Step 2", "Configure", "Point it at your source and output folders."],
      ["Step 3", "Watch", "Run it while you work."],
      ["Step 4", "Ship", "Use the same command in CI."],
    ],
  ],
});

const consumerApp = build({
  topics: ["Made for", ["Daily notes", "Offline capture", "Plain Markdown", "Quick search", "Device encryption", "Tags", "Export", "Quiet design"]],
  audience: [
    "Who Enjoys It",
    "A calm tool is not for everyone.",
    ["You write short notes through the day", "You want them available offline", "You like files you can take with you", "You prefer few settings"],
    ["You need team workspaces", "You want a feed or social features", "You rely on heavy databases", "You prefer everything in a browser tab"],
  ],
  outcomes: [
    "What It Helps With",
    "Small things that add up over a week.",
    [
      ["zap", "Capture quickly", "Open, type, done."],
      ["lock", "Keep it private", "Notes are encrypted on your device."],
      ["book", "Own your files", "Everything is ordinary Markdown."],
      ["target", "Find it again", "Search across every note."],
      ["clock", "Work offline", "Sync catches up when you reconnect."],
      ["calendar", "Look back", "See what you wrote and when."],
    ],
  ],
  compare: [
    "A Quieter Way",
    "How it differs from a crowded workspace.",
    "Typical workspace",
    "This app",
    [
      ["Opening", "Dashboards first", "A blank note"],
      ["Format", "Locked inside the service", "Markdown files"],
      ["Offline", "Partial", "Full capture"],
      ["Attention", "Badges and prompts", "Nothing blinking"],
    ],
  ],
  agenda: [
    "Your First Week",
    "An easy way to settle in.",
    [
      ["Day 1", "Write one note", "Anything on your mind."],
      ["Day 3", "Add tags", "Only the two or three you need."],
      ["Day 5", "Search", "Find something from earlier in the week."],
      ["Day 7", "Review", "Keep, move or delete."],
    ],
  ],
});

const portfolio = build({
  topics: ["Practice areas", ["Design systems", "Product interfaces", "React", "Accessibility", "Prototyping", "Performance", "Content design", "Handover"]],
  audience: [
    "Good Projects For Us",
    "So neither side loses time.",
    ["You have a real product and real users", "One person can make decisions", "You value clear scope over speed alone", "You want the team to own it afterwards"],
    ["You need a logo by tomorrow", "Scope changes daily with no owner", "You want a template reskinned", "Accessibility is out of scope"],
  ],
  outcomes: [
    "What Gets Delivered",
    "Concrete things your team keeps.",
    [
      ["target", "A written scope", "What is in, what is out, and why."],
      ["book", "Documented components", "Usage notes beside each one."],
      ["shield", "Accessibility checks", "Keyboard, contrast and screen reader passes."],
      ["zap", "Production code", "Reviewed and ready to merge."],
      ["users", "Handover sessions", "Walkthroughs for your team."],
      ["chart", "A measured baseline", "Performance numbers before and after."],
    ],
  ],
  compare: [
    "How The Work Differs",
    "Choices made at the start of a project.",
    "Common approach",
    "How we work",
    [
      ["Scope", "Grows quietly", "Written and agreed"],
      ["Design", "Static screens only", "Working components"],
      ["Feedback", "At the end", "Every week"],
      ["Handover", "A zip file", "Docs and sessions"],
    ],
  ],
  agenda: [
    "How A Project Runs",
    "Four stages with a review between each.",
    [
      ["Stage 1", "Discovery", "Goals, users and constraints."],
      ["Stage 2", "Direction", "A small number of options, tested."],
      ["Stage 3", "Build", "Components reviewed as they land."],
      ["Stage 4", "Handover", "Documentation and support window."],
    ],
  ],
});

const localService = build({
  topics: ["We handle", ["Heating", "Cooling", "Plumbing", "Water heaters", "Leaks", "Drains", "Maintenance", "Inspections"]],
  audience: [
    "When To Call Us",
    "Some jobs need a different specialist.",
    ["Something stopped working at home", "You want the price before work starts", "You need a same-day visit where available", "You want the work explained plainly"],
    ["It is a gas emergency: call your utility first", "The property is outside our area", "You need large commercial systems", "You want parts only, without a visit"],
  ],
  outcomes: [
    "What To Expect",
    "The same steps on every visit.",
    [
      ["clock", "An arrival window", "So you are not waiting all day."],
      ["message", "A plain diagnosis", "What failed and what your options are."],
      ["badge", "A flat quote", "Agreed before work begins."],
      ["shield", "A written warranty", "Terms you can keep."],
      ["target", "A tidy finish", "We clean up the work area."],
      ["calendar", "Follow-up", "Call us if anything changes."],
    ],
  ],
  compare: [
    "A Clearer Visit",
    "What we try to do differently.",
    "Often elsewhere",
    "With us",
    [
      ["Price", "Revealed after the work", "Quoted first"],
      ["Timing", "Sometime today", "A stated window"],
      ["Options", "One expensive fix", "Repair or replace, explained"],
      ["Paperwork", "A receipt", "Written warranty terms"],
    ],
  ],
  agenda: [
    "How A Visit Goes",
    "From your call to the finished job.",
    [
      ["Step 1", "You call", "Tell us what you are seeing."],
      ["Step 2", "We inspect", "On site, with photos where useful."],
      ["Step 3", "You decide", "Review the flat quote."],
      ["Step 4", "We repair", "Then walk you through it."],
    ],
  ],
});

const luxury = build({
  topics: ["The workshop", ["Oak-bark leather", "Cast brass", "Saddle stitching", "Hand finishing", "Small batches", "Repairs", "Care notes", "Made to order"]],
  audience: [
    "Made For A Certain Buyer",
    "Slow work suits some people better than others.",
    ["You keep things for years", "You like materials that change with use", "You can wait for a small batch", "You would rather repair than replace"],
    ["You need it this week", "You want a perfectly uniform finish", "You prefer synthetic materials", "You follow a new season every time"],
  ],
  outcomes: [
    "In The Details",
    "What to look for when it arrives.",
    [
      ["target", "Hand-finished edges", "Burnished one at a time."],
      ["shield", "Solid hardware", "Cast, not plated sheet."],
      ["book", "Care notes", "How to clean and condition."],
      ["clock", "Aging well", "Colour deepens with handling."],
      ["message", "Direct contact", "Ask the maker a question."],
      ["gift", "Plain packaging", "Protective and reusable."],
    ],
  ],
  compare: [
    "Two Ways Of Making",
    "Why the pieces take longer.",
    "Mass produced",
    "This workshop",
    [
      ["Leather", "Coated split", "Full grain, oak-bark tanned"],
      ["Stitch", "Machine lockstitch", "Hand saddle stitch"],
      ["Batches", "Thousands", "A few at a time"],
      ["Repairs", "Discard", "Send it back"],
    ],
  ],
  agenda: [
    "From Request To Delivery",
    "What happens after you ask.",
    [
      ["First", "Lookbook", "We send current pieces and lead times."],
      ["Then", "Choices", "Leather, hardware and size."],
      ["Next", "Making", "Cut, stitched and finished by hand."],
      ["Last", "Delivery", "With care notes."],
    ],
  ],
});

const BY_ARCHETYPE: Record<Archetype, Extras> = {
  webinar: trading,
  "dev-tool": devTool,
  "consumer-app": consumerApp,
  portfolio,
  "local-service": localService,
  "editorial-luxury": luxury,
};

/** Neutral study copy for webinar pages whose niche was explicitly set to something other than trading. */
const study = build({
  topics: ["In this class", ["Core concepts", "Worked examples", "Common mistakes", "Practice plan", "Review habits", "Open questions", "Resources", "Next steps"]],
  audience: [
    "Is This Class For You?",
    "A quick check before you reserve a seat.",
    ["You want the basics in a clear order", "You learn well from worked examples", "You have questions to ask live", "You will practise after the session"],
    ["You want shortcuts with no practice", "You expect guaranteed results", "You cannot attend a live session", "You already cover this comfortably"],
  ],
  outcomes: [
    "What You Take Away",
    "Things you can reuse after the session.",
    [
      ["target", "A clear starting point", "What to learn first and why."],
      ["book", "Notes to keep", "A short summary of the main ideas."],
      ["calendar", "A practice plan", "Small tasks for the week after."],
      ["brain", "A review habit", "How to check your own work."],
    ],
  ],
  compare: [
    "From Scattered To Structured",
    "The habits this class asks you to replace.",
    "Scattered",
    "Structured",
    [
      ["Learning", "Random videos", "A planned order"],
      ["Practice", "Now and then", "Small and regular"],
      ["Questions", "Left unanswered", "Asked live"],
      ["Progress", "Guessed", "Reviewed"],
    ],
  ],
  agenda: [
    "How The Session Runs",
    "One focused sitting.",
    [
      ["Part 1", "Foundations", "The ideas everything else rests on."],
      ["Part 2", "Examples", "Worked through step by step."],
      ["Part 3", "Practice", "What to try next."],
      ["Part 4", "Open questions", "Ask about anything from the session."],
    ],
  ],
});

/** Stored (id-tagged) copy for every later section kind. */
export function buildExtraContent(archetype: Archetype, niche: NicheTag) {
  const webinarTrading = archetype === "webinar" && (niche === "trading" || niche === "general");
  const set = archetype === "webinar" && !webinarTrading ? study : BY_ARCHETYPE[archetype];
  const tag = archetype === "webinar" ? (webinarTrading ? "trading" : "study") : archetype;
  const out = {} as Record<string, unknown>;
  for (const [key, value] of Object.entries(set)) out[key] = { id: `extra_${key}_${tag}`, ...structuredClone(value) };
  return out;
}
