/**
 * Bulk partner import: CSV text -> validated rows. Pure, so the admin form previews with exactly the
 * rules POST /api/admin/partners/bulk applies.
 *
 * Columns: name, email, phone, telegram. A header row is optional and may be in any order.
 * Telegram may be blank (added later); the other three are required.
 */
import { COUNTRIES } from "@/components/landing/country-data";
import { parseTelegramLink } from "@/lib/telegram/links";
import { checkMobile, emailSchema } from "@/lib/validation/contact";
import { isReservedSlug, slugify } from "@/lib/validation/partner";

export const BULK_MAX_ROWS = 200;
/** Characters. Enough for BULK_MAX_ROWS rows with room to spare. */
export const BULK_MAX_CHARS = 200_000;

export interface BulkRow {
  /** Record number in the pasted text, header included (matches the spreadsheet row). */
  line: number;
  name: string;
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  /** "" when it was not provided. */
  telegramLink: string;
  /** Original phone text, for messages. */
  phone: string;
  error: string | null;
}

export interface BulkResultRow {
  line: number;
  name: string;
  email: string;
  status: "created" | "failed";
  url?: string;
  slug?: string;
  telegramMissing?: boolean;
  error?: string;
}

type Column = "name" | "email" | "phone" | "telegram";
const COLUMNS: Column[] = ["name", "email", "phone", "telegram"];
const HEADERS: Record<Column, string[]> = {
  name: ["name", "fullname", "partner", "partnername", "mentorname"],
  email: ["email", "mail", "emailid", "emailaddress", "officialemail"],
  phone: ["phone", "phoneno", "phonenumber", "mobile", "mobileno", "mobilenumber", "contact", "contactnumber", "whatsapp", "whatsappnumber"],
  telegram: ["telegram", "telegramlink", "telegramchannel", "telegramchannellink", "telegramurl", "tg", "tglink"],
};

const DIAL_CODES = [...new Set(COUNTRIES.map((c) => c.dialCode.replace(/\D/g, "")))].sort((a, b) => b.length - a.length);

/** Comma, semicolon or tab (cells copied from Excel / Google Sheets), whichever the first line uses most. */
function detectDelimiter(text: string): string {
  const first = (text.split(/\r?\n/).find((l) => l.trim()) ?? "").replace(/"[^"]*"/g, "");
  const count = (d: string) => first.split(d).length - 1;
  return ["\t", ";"].reduce((best, d) => (count(d) > count(best) ? d : best), ",");
}

/** Splits delimited text into records; supports quoted cells with "" escapes and line breaks. */
export function parseDelimited(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell.trim());
    rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += ch;
  }
  if (cell || row.length) endRow();
  return rows;
}

const headerOf = (cell: string): Column | null => {
  const key = cell.toLowerCase().replace(/[^a-z]/g, "");
  return COLUMNS.find((c) => HEADERS[c].includes(key)) ?? null;
};

/** "+971 50…", "0091 98…", "91987…" or a plain Indian number. */
export function parsePhone(raw: string): { ok: true; code: string; number: string } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: false, error: "Phone is missing" };
  // Excel turns long numbers into 9.87E+09, which has already lost digits.
  if (/\de\+?\d/i.test(text)) return { ok: false, error: "Phone was shortened by Excel. Format the column as Text" };
  if (!/^[+\d\s().'-]+$/.test(text)) return { ok: false, error: "Phone has invalid characters" };
  let digits = text.replace(/\D/g, "");
  let international = text.replace(/^[\s'(]+/, "").startsWith("+");
  if (!international && digits.startsWith("00")) {
    international = true;
    digits = digits.slice(2);
  }
  let code = "91";
  if (international) {
    const match = DIAL_CODES.find((d) => digits.startsWith(d));
    if (!match) return { ok: false, error: "Unknown country code in phone" };
    code = match;
    digits = digits.slice(match.length);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  const checked = checkMobile(`+${code}`, digits);
  return checked.ok ? { ok: true, code: `+${code}`, number: checked.number } : checked;
}

const BLANK = /^(?:-+|n\/?a|nil|none|null)$/i;

/** Accepts a link, @username or username. Blank stays blank; null means it is not a Telegram channel link. */
export function normalizeTelegram(raw: string): string | null {
  const text = raw.trim();
  if (!text || BLANK.test(text)) return "";
  const candidate = /[/@:.]/.test(text) ? text : `@${text}`;
  const info = parseTelegramLink(candidate);
  if (info.kind === "public") return `https://t.me/${info.username}`;
  if (info.kind === "invite") return /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return null;
}

export function parseBulkPartners(text: string): { rows: BulkRow[]; error: string | null } {
  if (text.length > BULK_MAX_CHARS) return { rows: [], error: "That is too much text. Split it into smaller files." };
  const records = parseDelimited(text)
    .map((cells, i) => ({ cells, line: i + 1 }))
    .filter((r) => r.cells.some(Boolean));
  if (!records.length) return { rows: [], error: null };

  let order: (Column | null)[] = COLUMNS;
  const header = records[0].cells.map(headerOf);
  if (header.filter(Boolean).length >= 2) {
    order = header;
    records.shift();
    const missing = (["name", "email", "phone"] as const).filter((c) => !header.includes(c));
    if (missing.length) return { rows: [], error: `Missing column: ${missing.join(", ")}` };
  }
  if (records.length > BULK_MAX_ROWS) return { rows: [], error: `Up to ${BULK_MAX_ROWS} partners at a time (you have ${records.length}).` };

  const firstLineByEmail = new Map<string, number>();
  const rows = records.map(({ cells, line }): BulkRow => {
    const get = (c: Column) => {
      const i = order.indexOf(c);
      return i < 0 ? "" : (cells[i] ?? "").trim();
    };
    const name = get("name");
    const email = get("email").toLowerCase();
    const phone = get("phone");
    const parsedPhone = parsePhone(phone);
    const telegram = normalizeTelegram(get("telegram"));

    let error: string | null = null;
    if (name.length < 2) error = "Name is missing";
    else if (name.length > 100) error = "Name is too long";
    else if (!email) error = "Email is missing";
    else if (!emailSchema.safeParse(email).success) error = "Email is not valid";
    else if (!parsedPhone.ok) error = parsedPhone.error;
    else if (telegram === null) error = "Telegram link is not valid (leave it blank to add later)";
    else if (firstLineByEmail.has(email)) error = `Same email as row ${firstLineByEmail.get(email)}`;
    else firstLineByEmail.set(email, line);

    return {
      line,
      name,
      email,
      phone,
      phoneCountryCode: parsedPhone.ok ? parsedPhone.code : "",
      phoneNumber: parsedPhone.ok ? parsedPhone.number : "",
      telegramLink: telegram ?? "",
      error,
    };
  });
  return { rows, error: null };
}

/** Page slug from the name (email name for non-Latin names); adds -2, -3… when taken. Reserves it in `taken`. */
export function allocateSlug(name: string, email: string, taken: Set<string>): string {
  const clean = (s: string) => slugify(s.replace(/[_.]+/g, " ")).slice(0, 44).replace(/-+$/, "");
  const base = [clean(name), clean(email.split("@")[0])].find((s) => s.length >= 2) ?? "partner";
  let slug = base;
  for (let n = 2; taken.has(slug) || isReservedSlug(slug); n++) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}
