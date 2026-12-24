/** Search, sort, paging and CSV for tables whose rows are computed on the server. */
import { json } from "./http";

export interface TableSpec<T> {
  search: (row: T) => (string | null | undefined)[];
  /** Sortable columns. Missing values always sort last. */
  sort: Record<string, (row: T) => string | number | null | undefined>;
  defaultSort: string;
  csv: { name: string; columns: [header: string, value: (row: T) => string | number | null | undefined][] };
}
export const PAGE_SIZES = [10, 20, 25, 50, 100];

export function pageParams(sp: URLSearchParams): { page: number; pageSize: number } {
  const size = Number(sp.get("pageSize"));
  return { page: Math.max(1, Math.trunc(Number(sp.get("page"))) || 1), pageSize: PAGE_SIZES.includes(size) ? size : 20 };
}

export function sortRows<T>(rows: T[], get: (r: T) => string | number | null | undefined, dir: 1 | -1): T[] {
  return [...rows].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    const noX = x === null || x === undefined || x === "";
    const noY = y === null || y === undefined || y === "";
    if (noX || noY) return Number(noX) - Number(noY);
    return dir * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en", { numeric: true, sensitivity: "base" }));
  });
}

/** Spreadsheets run cells that start with = + - @: names typed by users are neutralised. Real numbers stay numbers. */
export function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v);
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function csvResponse<T>(name: string, columns: TableSpec<T>["csv"]["columns"], rows: T[]): Response {
  const body = [columns.map(([h]) => csvCell(h)).join(","), ...rows.map((r) => columns.map(([, f]) => csvCell(f(r))).join(","))].join("\r\n");
  return new Response(`\uFEFF${body}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "no-store" },
  });
}

/** ?q= &sort= &dir= &page= &pageSize= &format=csv (all matching rows). */
export function tableResponse<T>(all: T[], sp: URLSearchParams, spec: TableSpec<T>, extra: object = {}): Response {
  const q = (sp.get("q") ?? "").trim().toLowerCase().slice(0, 100);
  const found = q ? all.filter((r) => spec.search(r).some((v) => v?.toLowerCase().includes(q))) : all;
  const key = sp.get("sort") ?? "";
  const field = Object.hasOwn(spec.sort, key) ? key : spec.defaultSort;
  const dir = sp.get("dir") === "asc" ? 1 : -1;
  const rows = sortRows(found, spec.sort[field], dir);
  if (sp.get("format") === "csv") return csvResponse(spec.csv.name, spec.csv.columns, rows);
  const { page, pageSize } = pageParams(sp);
  return json({ ok: true, ...extra, rows: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize, sort: field, dir: dir === 1 ? "asc" : "desc" });
}
