"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import { Button, ErrorState, Input, NativeSelect, SegmentedControl, Skeleton, StatTile } from "@/components/admin/AdminPrimitives";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { APP_TZ_LABEL, dayOf, fmtDay, RANGE_PRESETS, type RangePreset } from "@/lib/app-time";
import { useFetch } from "@/lib/use-async";

export async function api<T = Record<string, unknown>>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, init ? { method: init.method ?? "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body ?? {}) } : { cache: "no-store" });
  const data = (await res.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null;
  if (!res.ok || !data) throw Object.assign(new Error(data?.error && !["forbidden", "unauthorized"].includes(data.error) ? data.error : res.status === 401 ? "Your session has ended. Sign in again." : "Could not load this. Please try again."), { status: res.status, data });
  return data;
}

export interface Options {
  viewer: { all: boolean; selfId: string | null; name: string };
  subadmins: { id: string; name: string; parentId: string | null; isActive: boolean }[];
  partners: { id: string; name: string; slug: string; owner: string; source: string }[];
  channels: { id: string; title: string; partnerId: string; owner: string }[];
  sources: { value: string; label: string }[];
}
export const useOptions = () => useFetch(() => api<Options>("/api/admin/insights/options"), []);

/** null is shown as "Not available", never as 0. */
export const num = (v: number | null | undefined): string => (v === null || v === undefined ? "Not available" : v.toLocaleString("en-IN"));
export const pct = (v: number | null | undefined): string => (v === null || v === undefined ? "Not available" : `${v}%`);
export const signed = (v: number | null | undefined): string => (v === null || v === undefined ? "Not available" : `${v > 0 ? "+" : ""}${v.toLocaleString("en-IN")}`);
export function Val({ v, kind = "num" }: { v: number | null | undefined; kind?: "num" | "pct" | "signed" }) {
  if (v === null || v === undefined) return <span className="text-xs text-warm-gray">Not available</span>;
  return <span className="tabular-nums">{kind === "pct" ? pct(v) : kind === "signed" ? signed(v) : num(v)}</span>;
}

type Keys = "range" | "from" | "to" | "subadmin" | "partner" | "channel" | "source" | "status";
export type Filters = Record<Keys, string>;
const KEYS: Keys[] = ["range", "from", "to", "subadmin", "partner", "channel", "source", "status"];

/** Filters live in the address, so a view can be reloaded and shared. */
export function useFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const text = sp.toString();
  const filters = useMemo(() => {
    const p = new URLSearchParams(text);
    return Object.fromEntries(KEYS.map((k) => [k, p.get(k) ?? ""])) as Filters;
  }, [text]);
  const set = useCallback((patch: Partial<Filters> & { tab?: string }) => {
    const p = new URLSearchParams(text);
    for (const [k, v] of Object.entries(patch)) if (v) p.set(k, v); else p.delete(k);
    router.replace(`${path}?${p}`, { scroll: false });
  }, [text, router, path]);
  const query = useMemo(() => new URLSearchParams(KEYS.filter((k) => filters[k]).map((k) => [k, filters[k]])).toString(), [filters]);
  return { filters, set, query, tab: sp.get("tab") ?? "" };
}

export function FilterBar({ options, filters, set, show = ["subadmin", "partner", "channel", "source"], statuses }: {
  options: Options | null; filters: Filters; set: (p: Partial<Filters>) => void; show?: ("subadmin" | "partner" | "channel" | "source")[]; statuses?: { value: string; label: string }[];
}) {
  const preset = (filters.range || "30d") as RangePreset;
  const today = dayOf(new Date());
  const partners = (options?.partners ?? []).filter((p) => (!filters.subadmin || p.owner === filters.subadmin) && (!filters.source || p.source === filters.source));
  const channels = (options?.channels ?? []).filter((c) => (!filters.subadmin || c.owner === filters.subadmin) && (!filters.partner || c.partnerId === filters.partner));
  const pick = (k: Keys, label: string, all: string, list: { id: string; name: string }[], also: Partial<Filters> = {}) => (
    <NativeSelect key={k} aria-label={label} className="w-full sm:w-44" value={filters[k]} onChange={(e) => set({ ...also, [k]: e.target.value })}>
      <option value="">{all}</option>
      {list.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </NativeSelect>
  );
  const active = show.some((k) => filters[k]) || !!filters.status;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="max-w-full overflow-x-auto">
          <SegmentedControl value={preset} onChange={(v) => set(v === "custom" ? { range: v, from: filters.from || today, to: filters.to || today } : { range: v, from: "", to: "" })} items={RANGE_PRESETS} />
        </div>
        {preset === "custom" && (
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="From" value={filters.from} onChange={(e) => e.target.value && set({ from: e.target.value })} />
            <span className="text-xs text-warm-gray">to</span>
            <Input type="date" aria-label="To" value={filters.to} onChange={(e) => e.target.value && set({ to: e.target.value })} />
          </div>
        )}
        <span className="text-xs text-warm-gray">Times in {APP_TZ_LABEL}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {show.includes("subadmin") && (options?.subadmins.length ?? 0) > 0 && pick("subadmin", "Sub-admin", "All sub-admins", options!.subadmins, { partner: "", channel: "" })}
        {show.includes("source") && (options?.sources.length ?? 0) > 1 && pick("source", "User source", "All sources", options!.sources.map((s) => ({ id: s.value, name: s.label })), { partner: "", channel: "" })}
        {show.includes("partner") && pick("partner", "Partner", "All partners", partners, { channel: "" })}
        {show.includes("channel") && pick("channel", "Channel", "All channels", channels.map((c) => ({ id: c.id, name: c.title })))}
        {statuses && pick("status", "Message status", "All statuses", statuses.map((s) => ({ id: s.value, name: s.label })))}
        {active && <Button variant="ghost" size="sm" onClick={() => set({ subadmin: "", partner: "", channel: "", source: "", status: "" })}>Clear filters</Button>}
      </div>
    </div>
  );
}

interface TableData<T> { rows: T[]; total: number; page: number; pageSize: number }
/** Table with server search, sorting, paging and CSV export. */
export function ServerTable<T extends { id: string | number }>({ url, query, columns, defaultSort, empty, onRowClick, version = 0, tools, searchPlaceholder }: {
  url: string; query: string; columns: Column<T>[]; defaultSort: string; empty: string; onRowClick?: (r: T) => void; version?: number; tools?: ReactNode; searchPlaceholder?: string;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sort, setSort] = useState<{ field: string; dir: "asc" | "desc" }>({ field: defaultSort, dir: "desc" });
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [prev, setPrev] = useState(query);
  if (prev !== query) {
    setPrev(query);
    setPage(1);
  }
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);
  const params = new URLSearchParams(query);
  if (q) params.set("q", q);
  params.set("sort", sort.field);
  params.set("dir", sort.dir);
  const base = params.toString();
  const { data, loading, error, reload } = useFetch(() => api<TableData<T>>(`${url}?${base}&page=${page}&pageSize=${pageSize}`), [url, base, page, pageSize, version]);
  return (
    <DataTable
      columns={columns} data={data?.rows ?? []} total={data?.total ?? 0} page={page} pageSize={pageSize} loading={loading && !data} isFetching={loading} error={error} onRetry={reload}
      sortField={sort.field} sortDir={sort.dir} onSortChange={(f) => { setSort((s) => ({ field: f, dir: s.field === f && s.dir === "desc" ? "asc" : "desc" })); setPage(1); }}
      onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} getRowId={(r) => String(r.id)} onRowClick={onRowClick} emptyMessage={empty}
      search={search} onSearchChange={setSearch} searchPlaceholder={searchPlaceholder}
      tools={<>{tools}{!!data?.total && <a className="inline-flex items-center gap-1.5 rounded-lg border border-stone-border px-3 py-1.5 text-sm font-medium hover:bg-stone-canvas" href={`${url}?${base}&format=csv`} download><Download className="size-4" />CSV</a>}</>}
    />
  );
}

/** Change against the previous period, only when both numbers exist. */
export function delta(now: number | null, before: number | null): { value: string; positive: boolean } | undefined {
  if (now === null || before === null || before === 0) return undefined;
  const c = Math.round(((now - before) / Math.abs(before)) * 1000) / 10;
  return { value: `${c > 0 ? "+" : ""}${c}%`, positive: c >= 0 };
}
export function Stat({ label, now, before, tooltip, kind = "num", note }: { label: string; now: number | null; before?: number | null; tooltip?: string; kind?: "num" | "pct" | "signed"; note?: string }) {
  const show = kind === "pct" ? pct(now) : kind === "signed" ? signed(now) : num(now);
  return <StatTile label={label} tooltip={tooltip} value={now === null ? <span className="text-base font-medium text-warm-gray">Not available</span> : show} subtext={note ?? (before === undefined ? undefined : `Before: ${before === null ? "not available" : num(before)}`)} delta={before === undefined ? undefined : delta(now, before)} />;
}
export function Loading({ error, retry }: { error?: string | null; retry: () => void }) {
  if (error) return <ErrorState message={error} onRetry={retry} />;
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>;
}
export const rangeText = (r: { from: string; to: string }) => (r.from === r.to ? fmtDay(r.from, true) : `${fmtDay(r.from)} to ${fmtDay(r.to, true)}`);
export function Shell({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl min-w-0 space-y-5">{children}</div>;
}
