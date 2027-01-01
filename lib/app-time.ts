/**
 * One timezone for the whole product: ranges, daily snapshots, the calendar and every date shown in the
 * dashboards. Always Indian time. Pure: used on the server and in the browser.
 */
export const APP_TZ = "Asia/Kolkata";
export const APP_TZ_LABEL = "IST";

const DAY_MS = 86_400_000;
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

/** Calendar day (YYYY-MM-DD) of an instant in the app timezone. */
export const dayOf = (d: Date | string | number): string => dayFmt.format(new Date(d));
export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
export const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);

function offsetMs(at: number): number {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(at / 1000) * 1000;
}
/** "YYYY-MM-DD" + "HH:mm" on the app timezone's clock → instant. */
export function zonedInstant(day: string, time = "00:00"): Date {
  const wall = Date.parse(`${day}T${time}:00Z`);
  let t = wall - offsetMs(wall);
  t = wall - offsetMs(t); // second pass: right next to a clock change
  return new Date(t);
}
/** Two picked days (either may be empty or wrong) → a filter on an instant, both days included. null = no limit. */
export function dayBounds(from: unknown, to: unknown): { $gte?: Date; $lt?: Date } | null {
  const b = { ...(isDay(from) ? { $gte: zonedInstant(from) } : {}), ...(isDay(to) ? { $lt: zonedInstant(addDays(to, 1)) } : {}) };
  return Object.keys(b).length ? b : null;
}
/** Value for <input type="datetime-local"> on the app timezone's clock, and back. */
export const toZonedInput = (d: Date | string): string => {
  const t = new Date(d).getTime();
  return new Date(t + offsetMs(t)).toISOString().slice(0, 16);
};
export function fromZonedInput(v: string): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(v);
  return m && isDay(m[1]) ? zonedInstant(m[1], m[2]) : null;
}

export const fmtDateTime = (d: Date | string | null | undefined): string =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: APP_TZ, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
export const fmtDate = (d: Date | string | null | undefined): string =>
  d ? new Date(d).toLocaleDateString("en-IN", { timeZone: APP_TZ, day: "numeric", month: "short", year: "numeric" }) : "—";
export const fmtTime = (d: Date | string): string => new Date(d).toLocaleTimeString("en-IN", { timeZone: APP_TZ, hour: "numeric", minute: "2-digit" });
export const fmtDay = (day: string, withYear = false): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });

// ---------------------------------------------------------------- ranges
export const RANGE_PRESETS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number]["value"];

export interface DayRange {
  /** First and last day, both included. */
  from: string;
  to: string;
  /** Instants: start included, end excluded. */
  start: Date;
  end: Date;
  days: number;
}
export const MAX_RANGE_DAYS = 366;

export function makeRange(from: string, to: string): DayRange {
  return { from, to, start: zonedInstant(from), end: zonedInstant(addDays(to, 1)), days: daysBetween(from, to) + 1 };
}

/** ?range=today|7d|30d|month|custom&from=&to= → the range and the equally long period right before it. */
export function parseRange(sp: URLSearchParams, now: Date = new Date()): { preset: RangePreset; range: DayRange; previous: DayRange } {
  const today = dayOf(now);
  let preset = (RANGE_PRESETS.find((p) => p.value === sp.get("range"))?.value ?? "30d") as RangePreset;
  let from = addDays(today, -29);
  let to = today;
  if (preset === "today") from = today;
  else if (preset === "7d") from = addDays(today, -6);
  else if (preset === "month") from = `${today.slice(0, 8)}01`;
  else if (preset === "custom") {
    const a = sp.get("from");
    const b = sp.get("to");
    if (isDay(a) && isDay(b)) {
      [from, to] = a <= b ? [a, b] : [b, a];
      if (daysBetween(from, to) >= MAX_RANGE_DAYS) from = addDays(to, -(MAX_RANGE_DAYS - 1));
    } else preset = "30d";
  }
  const range = makeRange(from, to);
  return { preset, range, previous: makeRange(addDays(from, -range.days), addDays(from, -1)) };
}
export const eachDay = (r: Pick<DayRange, "from" | "days">): string[] => Array.from({ length: r.days }, (_, i) => addDays(r.from, i));
