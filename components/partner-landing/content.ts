/** All copy of the Partner Program page (/partner). Facts come from the FCL partner brief: do not add numbers, quotes or rules here. */
export const JOIN_PATH = "/partner/join";
export const JOIN_URL = "https://freecourselink.com/partner/join";
export const LINK_HOST = "freecourselink.com";
export const EXAMPLE_PAGE = "/yash-aggarwal";

export const DISCLAIMER = "Example only, not a promise of income. It assumes ₹5,000 per customer and a 20% share. Your actual share is set for your account.";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rupees = (n: number) => inr.format(n);

/** What a visitor's name looks like as a partner link. The real check happens in the join form. */
export const toSlug = (name: string) => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "yourname";

export const WORK = [
  { task: "Design a page", effort: "Build it, host it, keep it fresh" },
  { task: "Collect leads", effort: "Set up forms, save every reply safely" },
  { task: "Post every day", effort: "Keep a channel alive even on busy days" },
  { task: "Run live classes", effort: "Plan, remind, teach, take questions" },
  { task: "Sell and follow up", effort: "Answer doubts one person at a time" },
  { task: "Track who paid", effort: "Match names and payments across apps" },
];

export const DEAL = [
  { title: "You share a link", body: "In your bio, stories, videos and channel.", detail: "One link. No website, no cost." },
  { title: "We do the work", body: "We build your page, run classes, keep your Telegram active and sell.", detail: "Page made for you, posts and reminders sent, payments handled." },
  { title: "You earn a share", body: "When your leads pay, a share of that revenue is yours.", detail: "Tagged to your name, matched to real payments, shown in your portal." },
];

export const YOUR_JOB = [
  { title: "Create content", body: "Reels, videos and posts, the way you do now." },
  { title: "Share your link", body: "Put it where your followers already look." },
];
export const OUR_JOB = [
  { title: "Your branded page", body: "Built, hosted and kept online" },
  { title: "Page changes", body: "You ask, we update it" },
  { title: "Lead capture", body: "Every sign-up saved under you" },
  { title: "Free live classes", body: "Planned and taught" },
  { title: "Daily Telegram posts", body: "In your name and your style" },
  { title: "Class reminders", body: "So people actually turn up" },
  { title: "Sales and enrolment", body: "We answer, explain and close" },
  { title: "Earnings portal", body: "Leads, payments and your share" },
];

export const PAGE_STYLES = [
  { id: "priya", name: "Priya's Trading Room", tagline: "Charts, explained calmly", color: "#1d5fe0", ink: "#ffffff", paper: "#ffffff", text: "#0f1f3d", radius: 14 },
  { id: "karan", name: "Karan Charts", tagline: "One setup at a time", color: "#f2b33d", ink: "#0f1f3d", paper: "#0f1f3d", text: "#ffffff", radius: 4 },
  { id: "desk", name: "The Market Desk", tagline: "Your morning market class", color: "#0f1f3d", ink: "#ffffff", paper: "#eaf1ff", text: "#0f1f3d", radius: 999 },
];
export const PAGE_CHANGES = ["Logo and brand colour", "Headline, tagline and bio", "Layout, fonts and style", "Sections and their order", "Telegram and WhatsApp links", "Your own student reviews"];
export const EXAMPLE_POINTS = ["Repeatable chart process", "Strict risk framing", "Live case breakdown", "Open mentor Q&A"];

export const PLACES = [
  { id: "bio", label: "Instagram bio", tip: "Your main link, one tap away." },
  { id: "reels", label: "Reels and shorts", tip: "One idea in 30 to 60 seconds, then “link in bio”." },
  { id: "youtube", label: "YouTube", tip: "First line of the description, plus a pinned comment." },
  { id: "stories", label: "Lives and stories", tip: "Mention the class and add a link sticker." },
  { id: "telegram", label: "Telegram", tip: "Pin it at the top of your channel." },
  { id: "whatsapp", label: "WhatsApp", tip: "Groups, status and replies to questions." },
];
export const copyTexts = (link: string) => [
  { id: "bio", label: "Bio", text: `I teach trading the simple way. Join my free live class (partner link): ${link}` },
  { id: "reel", label: "End of reel", text: "Want to see this explained live, with your questions answered? There is a free class. My partner link is in the bio." },
  { id: "story", label: "Story", text: "New to trading? Start with a free live class. Learn how to read a chart and manage risk. Tap to join. #partner" },
  { id: "channel", label: "Channel message", text: `Many of you ask where to start. This free live class covers the basics and takes questions. Register here (partner link): ${link}` },
];

export const JOURNEY = [
  { verb: "They click", body: "Your link opens your page.", you: "Your part is done.", us: "" },
  { verb: "They register", body: "They fill in a short form.", you: "You see a new lead in My Leads.", us: "" },
  { verb: "They learn", body: "They join the channel and a free live class.", you: "", us: "We handle the posts, the reminders and the class." },
  { verb: "They enrol", body: "They choose to become a customer.", you: "", us: "We handle questions, sales and payment." },
  { verb: "You earn", body: "The payment is matched to you.", you: "Your share is shown next to it.", us: "" },
];

export const TELEGRAM_POINTS = [
  { title: "Set up once", body: "Make the FCL bot an admin of your channel. That is the whole setup." },
  { title: "Sounds like you", body: "Messages are rewritten to match your voice and go out under your name." },
  { title: "Hear it first", body: "Preview the voice on a sample message before you save it." },
  { title: "Your channel, your call", body: "Disconnect the bot any time." },
];
export const TELEGRAM_SAMPLES = [
  { time: "9:00 AM", text: "Good morning! Three levels to watch today, with the chart below.", chart: true },
  { time: "4:00 PM", text: "Reminder: our free live class is at 7 PM tonight. Bring your questions.", chart: false },
  { time: "9:30 PM", text: "Missed the class? Here are the key takeaways.", chart: false },
];

export const EARNING_BARS = [10, 25, 50, 100].map((leads) => ({ leads, share: leads * 5000 * 0.2 }));

export const LEVERS = [
  { who: "You lead", title: "More people click", items: ["Link in every bio", "Mention the class in each video", "Reshare it in stories every week"] },
  { who: "Together", title: "More people register", items: ["A clear page in your name and colours", "A short form made for phones", "Headline changes to test"] },
  { who: "We lead", title: "More people enrol", items: ["Daily posts", "Live classes with Q&A", "Follow-up and closing"] },
];

export const SETUP = [
  { title: "Create your page", body: "Name, logo, colour and Telegram channel link. It takes a few minutes, and your page goes live as soon as the form is filled in." },
  { title: "Ask for changes", body: "Send us an example you like." },
  { title: "Connect Telegram", body: "Add the bot as an admin, on the same channel as your page." },
  { title: "Finish setup", body: "A short checklist in your portal. Keep your phone and email ready." },
  { title: "Share your link", body: "Bio first, then your next story and video." },
];

export const WEEK = [
  { title: "Go live", body: "Create your page and put the link in every bio." },
  { title: "Tell your story", body: "Post why you are sharing this free class." },
  { title: "One reel", body: "One trading idea, ending with “link in bio”." },
  { title: "Pin it", body: "In your Telegram and WhatsApp groups." },
  { title: "YouTube", body: "Add the link to your most-watched videos." },
  { title: "Go live on air", body: "A short session. Mention the class." },
  { title: "Check your portal", body: "See your leads and plan next week." },
];

export const FIT = ["You share useful content", "People ask you where to learn", "You want income without running a sales team", "You have a Telegram channel, or will start one", "You want clear numbers"];
export const NOT_FIT = ["You expect income without sharing the link", "You plan to promise returns", "You want to buy or scrape contact lists", "You would hide that it is a partner link", "You cannot follow the program rules"];

export const FAQ = [
  { q: "What does it cost?", a: "Nothing. Joining, your page and your portal are free." },
  { q: "What is my percentage?", a: "It is set with you, and shown in your portal next to the revenue." },
  { q: "What if my lead signs up again through someone else?", a: "The first partner to bring a person keeps them." },
  { q: "Do I need tech or trading knowledge?", a: "No tech. If you do not teach, FCL mentors run the classes." },
  { q: "Can I see my leads' phone numbers?", a: "They are partly hidden to protect your followers. You still see every lead and every payment." },
  { q: "Do I need a big audience?", a: "There is no minimum. Trust matters more than follower count." },
  { q: "Can I change my page later?", a: "Yes, any time. Tell our team what you want and we update it." },
  { q: "Is there anything I must not do?", a: "Never promise profits, and always say it is a partner link." },
];
