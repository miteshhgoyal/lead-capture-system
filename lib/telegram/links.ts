/**
 * Telegram link helpers (pure, safe on client and server).
 * The landing page link decides which channel a partner must connect first.
 */

const HOSTS = /^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\//i;
const USERNAME = /^[a-z][a-z0-9_]{3,31}$/i;
/** Paths on t.me that are not a public channel username. */
const NOT_USERNAMES = new Set(["joinchat", "c", "addlist", "share", "proxy", "socks", "iv", "login", "setlanguage", "addstickers", "addemoji"]);

export type TelegramLinkInfo =
  | { kind: "public"; username: string }
  | { kind: "invite" }
  | { kind: "unknown" };

/** Classifies a Telegram link: public @username channel, private invite link, or something else. */
export function parseTelegramLink(link: string | null | undefined): TelegramLinkInfo {
  const raw = String(link ?? "").trim();
  if (!raw) return { kind: "unknown" };
  if (raw.startsWith("@")) {
    const u = raw.slice(1);
    return USERNAME.test(u) ? { kind: "public", username: u.toLowerCase() } : { kind: "unknown" };
  }
  if (/^tg:\/\/resolve\?/i.test(raw)) {
    const m = /[?&]domain=([a-z0-9_]+)/i.exec(raw);
    return m && USERNAME.test(m[1]) ? { kind: "public", username: m[1].toLowerCase() } : { kind: "unknown" };
  }
  if (!HOSTS.test(raw)) return { kind: "unknown" };
  const path = raw.replace(HOSTS, "").split(/[?#]/)[0].replace(/\/+$/, "");
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { kind: "unknown" };
  if (parts[0].startsWith("+") || parts[0].toLowerCase() === "joinchat") return { kind: "invite" };
  // t.me/s/<name> is the web preview of a public channel.
  const name = parts[0].toLowerCase() === "s" && parts[1] ? parts[1] : parts[0];
  if (NOT_USERNAMES.has(name.toLowerCase()) || !USERNAME.test(name)) return { kind: "unknown" };
  return { kind: "public", username: name.toLowerCase() };
}

/** Lowercase username of a public channel link, or null. */
export const channelUsername = (link: string | null | undefined): string | null => {
  const info = parseTelegramLink(link);
  return info.kind === "public" ? info.username : null;
};

/** Normalises a username the bot reports ("@Name", "name") for comparison. */
export const normUsername = (u: unknown): string | null => {
  const s = String(u ?? "").trim().replace(/^@/, "").toLowerCase();
  return s && USERNAME.test(s) ? s : null;
};
