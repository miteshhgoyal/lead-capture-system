"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Bookmark, ChevronLeft, ChevronRight, Columns3, Download, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { FilterRegistry, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { TableToolbar } from "@/components/ui/TableToolbar";
import { Button, EmptyState, ErrorState, Skeleton } from "./AdminPrimitives";

const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

export interface Column<T> {
  key: string;
  header: string;
  /** Server sort when `onSortChange` is passed; set `false` to disable sorting completely on action/checkbox columns. */
  sortable?: boolean;
  sortKey?: string;
  numeric?: boolean;
  render?: (row: T, index?: number) => ReactNode;
  align?: "left" | "center" | "right";
  defaultVisible?: boolean;
  headerClassName?: string;
  cellClassName?: string;
}

// --- sorting every column --------------------------------------------------------
// A column with server sort (`sortable: true` + `onSortChange`) sorts on the server.
// Any other column (unless `sortable === false` or empty header) sorts the rows on
// screen by their visible text (numbers, ₹ amounts, % and dates compared properly).
type CellValue = { empty: true } | { empty: false; n: number } | { empty: false; t: string };

function cellValue(raw: string): CellValue {
  const t = raw.replace(/\s+/g, " ").trim();
  if (t === "" || t === "-" || t === "\u2014" || t === "\u2013") return { empty: true };
  if (/^[\u20b9$+-]?\s?[\d,]+(\.\d+)?\s?%?$/.test(t)) {
    return { empty: false, n: Number(t.replace(/[\u20b9$,%\s]/g, "")) };
  }
  if (/\b(19|20)\d{2}\b/.test(t) || /^\d{1,2}:\d{2}/.test(t)) {
    const d = Date.parse(t.replace(/\bat\b/i, ""));
    if (!Number.isNaN(d)) return { empty: false, n: d };
  }
  return { empty: false, t: t.toLowerCase() };
}

function compareCells(a: CellValue, b: CellValue, dir: 1 | -1): number {
  if (a.empty || b.empty) return a.empty === b.empty ? 0 : a.empty ? 1 : -1;
  if ("n" in a && "n" in b) return (a.n - b.n) * dir;
  const as = "n" in a ? String(a.n) : a.t;
  const bs = "n" in b ? String(b.n) : b.t;
  return as.localeCompare(bs, undefined, { numeric: true }) * dir;
}

// --- density (comfortable / compact), remembered on this device ------------------
const DENSITY_KEY = "crm:density";
const listeners = new Set<() => void>();

function readDensity(): "comfortable" | "compact" {
  try {
    return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable";
  }
}

function useDensity() {
  const density = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readDensity,
    () => "comfortable" as const
  );
  const toggle = () => {
    try {
      localStorage.setItem(DENSITY_KEY, density === "compact" ? "comfortable" : "compact");
    } catch {
      /* storage blocked */
    }
    listeners.forEach((l) => l());
  };
  return [density, toggle] as const;
}

// --- saved views and CSV of chosen rows ------------------------------------------
type SavedView = {
  name: string;
  search: string;
  columns: string[];
  sort: { field: string; dir: "asc" | "desc" } | null;
  filters: [string, string, string?][];
};

const filterValue = (f: UnifiedFilterDef): [string, string, string?] =>
  f.kind === "select" ? [f.key, f.value] : f.kind === "daterange" ? [f.key, f.from, f.to] : [f.key, f.min, f.max];

function applyFilter(f: UnifiedFilterDef, [, a, b = ""]: [string, string, string?]) {
  if (f.kind === "select") {
    if (f.value !== a) f.onChange(a);
  } else if (f.kind === "daterange") {
    if (f.from !== a || f.to !== b) f.onChange(a, b);
  } else if (f.min !== a || f.max !== b) f.onChange(a, b);
}

function downloadCsv(rows: Record<string, string>[], headers: string[], name: string) {
  // A leading =, +, - or @ would run as a formula in a spreadsheet.
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const text = [headers, ...rows.map((r) => headers.map((h) => r[h] ?? ""))].map((r) => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv" }));
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

const menuButton =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[7px] border border-stone-border bg-pure-white px-2.5 text-xs font-medium text-ink-black transition hover:bg-stone-canvas";
const menuPanel =
  "absolute right-0 top-full z-30 mt-1 max-h-72 w-52 overflow-y-auto rounded-[10px] border border-stone-border bg-pure-white p-1 shadow-seline-xl";

// --- drag-to-scroll for wide tables ----------------------------------------------
function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let active = false;
    let startX = 0;
    let scrollLeft = 0;

    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest("a,button,input,select,textarea,label,[role='button']")) return;
      if (el.scrollWidth <= el.clientWidth) return;
      active = true;
      startX = e.pageX - el.offsetLeft;
      scrollLeft = el.scrollLeft;
    };
    const onMove = (e: MouseEvent) => {
      if (!active) return;
      e.preventDefault();
      const x = e.pageX - el.offsetLeft;
      el.scrollLeft = scrollLeft - (x - startX);
    };
    const onUp = () => {
      active = false;
    };

    el.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      el.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);
  return ref;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  loading?: boolean;
  isFetching?: boolean;
  error?: string | null;
  sortField?: string;
  sortDir?: "asc" | "desc";
  selectedIds?: string[];
  getRowId?: (row: T) => string;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  onSortChange?: (field: string) => void;
  onSelectionChange?: (selectedIds: string[]) => void;
  onRowClick?: (row: T) => void;
  onRetry?: () => void;
  emptyMessage?: string;
  /** Backwards-compatible info/chips in toolbar Row 1 left/tools. */
  toolbarExtra?: ReactNode;
  /** Controlled search in TableToolbar Row 1. */
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Right side of TableToolbar Row 1 (next to Columns & Density). */
  tools?: ReactNode;
  /** Full-width Row 2 filter bar inside TableToolbar. */
  toolbar?: ReactNode;
  /** Optional Row 3 legend inside TableToolbar. */
  legend?: ReactNode;
  /** Flat style (no card border/shadow), useful inside modals/drawers. */
  flat?: boolean;
  /** Optional totals row (`<tr>` with `<td>`s) rendered in a sticky `<tfoot>`. */
  footer?: ReactNode;
  rowClassName?: (row: T) => string;
  hideToolbar?: boolean;
  hideColumnsToggle?: boolean;
  hideDensityToggle?: boolean;
}

export function DataTable<T>({
  columns,
  data,
  total,
  page,
  pageSize,
  loading = false,
  isFetching = false,
  error = null,
  sortField,
  sortDir = "desc",
  selectedIds = [],
  getRowId,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onSelectionChange,
  onRowClick,
  onRetry,
  emptyMessage = "Nothing here yet.",
  toolbarExtra,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  tools,
  toolbar,
  legend,
  flat = false,
  footer,
  rowClassName,
  hideToolbar = false,
  hideColumnsToggle = false,
  hideDensityToggle = false,
}: DataTableProps<T>) {
  const [density, toggleDensity] = useDensity();
  const scrollRef = useDragScroll<HTMLDivElement>();
  const [visibleKeys, setVisibleKeys] = useState<string[]>(
    () => columns.filter((c) => c.defaultVisible !== false).map((c) => c.key)
  );
  const [menu, setMenu] = useState<"" | "sort" | "columns" | "views">("");
  const showColMenu = menu === "columns";
  const pathname = usePathname();
  const registry = useRef<UnifiedFilterDef[]>([]);
  const viewsKey = `fcl:views:${pathname}:${columns.map((c) => c.key).join(",")}`;
  const [views, setViews] = useState<SavedView[]>([]);
  const [pending, setPending] = useState<SavedView | null>(null);
  const [picked, setPicked] = useState<Map<string, Record<string, string>>>(() => new Map());
  const colMenuRef = useRef<HTMLDivElement>(null);

  const [localSort, setLocalSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const bodyRef = useRef<HTMLTableSectionElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setMenu("");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeColumns = columns.filter((c) => visibleKeys.includes(c.key));
  // Without the page's own bulk actions, ticked rows can still be exported.
  const ownSelection = !onSelectionChange && Boolean(getRowId) && !flat && !hideToolbar;
  const hasSelection = Boolean(onSelectionChange && getRowId) || ownSelection;
  const chosen = ownSelection ? [...picked.keys()] : selectedIds;
  const allSelected = hasSelection && data.length > 0 && data.every((row) => chosen.includes(getRowId!(row)));
  const exportable = activeColumns.filter((c) => c.header.trim() !== "" && c.key !== "actions" && c.key !== "select");
  // Sorting only the loaded page would be wrong, so it needs the server or the whole list.
  const allLoaded = total <= data.length;
  const sortable = columns.flatMap((c) => {
    if (c.header.trim() === "" || c.key === "actions" || c.key === "select" || c.sortable === false) return [];
    const server = c.sortable && onSortChange ? c.sortKey || c.key : undefined;
    return server || allLoaded ? [{ key: c.key, label: c.header, server }] : [];
  });

  const snapshot = (ids: string[]) => {
    const rows = new Map(picked);
    const trs = [...(bodyRef.current?.querySelectorAll<HTMLTableRowElement>("tr[data-row-id]") ?? [])];
    for (const id of ids) {
      const tr = trs.find((t) => t.dataset.rowId === id);
      if (!tr) continue;
      rows.set(id, Object.fromEntries(exportable.map((c) => [c.header, tr.querySelector<HTMLElement>(`td[data-col-id="${CSS.escape(c.key)}"]`)?.innerText.replace(/\s+/g, " ").trim() ?? ""])));
    }
    return rows;
  };
  // Rows are copied as they are ticked, so ones from other pages can still be exported.
  const setChosen = (ids: string[]) => {
    const next = snapshot(ids);
    for (const id of [...next.keys()]) if (!ids.includes(id)) next.delete(id);
    setPicked(next);
    if (!ownSelection) onSelectionChange?.(ids);
  };
  const exportChosen = () => {
    const rows = snapshot(chosen);
    downloadCsv([...rows].filter(([id]) => chosen.includes(id)).map(([, r]) => r), exportable.map((c) => c.header), "selected-rows");
  };

  const openViews = () => {
    try {
      setViews(JSON.parse(localStorage.getItem(viewsKey) ?? "[]") as SavedView[]);
    } catch {
      setViews([]);
    }
    setMenu((m) => (m === "views" ? "" : "views"));
  };
  const storeViews = (next: SavedView[]) => {
    setViews(next);
    try {
      localStorage.setItem(viewsKey, JSON.stringify(next));
    } catch {
      /* storage blocked */
    }
  };
  const saveView = () => {
    const name = window.prompt("Name this view", `View ${views.length + 1}`)?.trim();
    if (!name) return;
    const view: SavedView = {
      name,
      search: search ?? "",
      columns: visibleKeys,
      sort: localSort ? { field: localSort.id, dir: localSort.dir } : sortField ? { field: sortField, dir: sortDir } : null,
      filters: registry.current.map(filterValue),
    };
    storeViews([...views.filter((v) => v.name !== name), view]);
  };
  const openView = (v: SavedView) => {
    setMenu("");
    setVisibleKeys(v.columns);
    onSearchChange?.(v.search);
    setLocalSort(v.sort && !onSortChange ? { id: v.sort.field, dir: v.sort.dir } : null);
    setPending(v);
  };
  // One change per render, so filters that build on each other's state all land.
  const sortTries = useRef(0);
  useEffect(() => {
    if (!pending) {
      sortTries.current = 0;
      return;
    }
    const next = registry.current.find((f) => {
      const saved = pending.filters.find((s) => s[0] === f.key);
      return saved && filterValue(f).join("\u0000") !== saved.join("\u0000");
    });
    if (next) applyFilter(next, pending.filters.find((s) => s[0] === next.key)!);
    else if (onSortChange && pending.sort && (sortField !== pending.sort.field || sortDir !== pending.sort.dir) && sortTries.current < 2) {
      sortTries.current += 1;
      onSortChange(pending.sort.field);
    } else setPending(null);
  });

  const baseEntries = useMemo(
    () =>
      data.map((row, idx) => ({
        row,
        idx,
        id: getRowId ? getRowId(row) : String(idx),
      })),
    [data, getRowId]
  );

  const orderedEntries = useMemo(() => {
    if (!localSort || order.length === 0) return baseEntries;
    const pos = new Map<string, number>(order.map((id, i) => [id, i]));
    return [...baseEntries].sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
  }, [baseEntries, localSort, order]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!localSort || !body) return;
    const dir: 1 | -1 = localSort.dir === "asc" ? 1 : -1;
    const entries = [...body.querySelectorAll<HTMLTableRowElement>("tr[data-row-id]")].map((tr) => ({
      id: tr.dataset.rowId ?? "",
      v: cellValue(tr.querySelector<HTMLElement>(`td[data-col-id="${CSS.escape(localSort.id)}"]`)?.textContent ?? ""),
    }));
    entries.sort((a, b) => compareCells(a.v, b.v, dir));
    const next = entries.map((e) => e.id);
    setOrder((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
  }, [localSort, baseEntries]);

  const handleSelectAll = () => {
    if (!getRowId) return;
    const ids = data.map((r) => getRowId(r));
    setChosen(allSelected ? chosen.filter((id) => !ids.includes(id)) : Array.from(new Set([...chosen, ...ids])));
  };

  const handleSelectRow = (id: string) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const showSkeleton = loading && data.length === 0;
  const cellPad = density === "compact" ? "px-2.5 py-1 text-xs" : "px-2.5 py-2 text-sm";
  const stickyFirst = "first:sticky first:left-0 first:z-[1]";

  const sortDropdown = sortable.length > 0 && (
    <div className="relative">
      <button type="button" aria-expanded={menu === "sort"} onClick={() => setMenu((m) => (m === "sort" ? "" : "sort"))} className={menuButton}>
        <ArrowUpDown className="size-3.5 text-warm-gray" strokeWidth={1.5} aria-hidden="true" />
        <span>Sort</span>
      </button>
      {menu === "sort" && (
        <div className={menuPanel}>
          {sortable.map((o) => {
            const dir = o.server ? (sortField === o.server && !localSort ? sortDir : undefined) : localSort?.id === o.key ? localSort.dir : undefined;
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => {
                  if (o.server) {
                    setLocalSort(null);
                    onSortChange?.(o.server);
                  } else setLocalSort({ id: o.key, dir: dir === "asc" ? "desc" : "asc" });
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-stone-canvas ${dir ? "font-semibold text-blue-signal" : "text-ink-black"}`}
              >
                <span className="truncate">{o.label}</span>
                {dir === "asc" ? <ArrowUp className="size-3" /> : dir === "desc" ? <ArrowDown className="size-3" /> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const viewsDropdown = (
    <div className="relative">
      <button type="button" aria-expanded={menu === "views"} onClick={openViews} className={menuButton}>
        <Bookmark className="size-3.5 text-warm-gray" strokeWidth={1.5} aria-hidden="true" />
        <span>Views</span>
      </button>
      {menu === "views" && (
        <div className={menuPanel}>
          <button type="button" onClick={saveView} className="w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-xs font-semibold text-blue-signal hover:bg-stone-canvas">
            Save current view
          </button>
          {views.map((v) => (
            <div key={v.name} className="flex items-center rounded-md hover:bg-stone-canvas">
              <button type="button" onClick={() => openView(v)} className="min-w-0 flex-1 cursor-pointer truncate px-2.5 py-1.5 text-left text-xs">
                {v.name}
              </button>
              <button type="button" aria-label={`Delete view ${v.name}`} onClick={() => storeViews(views.filter((x) => x.name !== v.name))} className="cursor-pointer p-1.5 text-warm-gray hover:text-down">
                <X className="size-3" />
              </button>
            </div>
          ))}
          <p className="px-2.5 py-1 text-[11px] text-ash-gray">Saved on this device.</p>
        </div>
      )}
    </div>
  );

  const columnsDropdown = !hideColumnsToggle ? (
    <div className="relative">
      <button
        type="button"
        aria-expanded={showColMenu}
        onClick={() => setMenu((m) => (m === "columns" ? "" : "columns"))}
        className={menuButton}
      >
        <Columns3 className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
        <span>Columns</span>
      </button>
      {showColMenu && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-48 portal-card rounded-xl border border-stone-border bg-pure-white p-1.5 shadow-seline-xl animate-[f-fadein_.15s_ease-out]">
          <div className="px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-ash-gray">
            Toggle columns
          </div>
          {columns.map((col) => (
            <label
              key={col.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-xs text-ink-black transition hover:bg-stone-canvas"
            >
              <input
                type="checkbox"
                checked={visibleKeys.includes(col.key)}
                onChange={() => {
                  if (visibleKeys.includes(col.key)) {
                    if (visibleKeys.length > 1) {
                      setVisibleKeys(visibleKeys.filter((k) => k !== col.key));
                    }
                  } else {
                    setVisibleKeys([...visibleKeys, col.key]);
                  }
                }}
                className="size-3.5 rounded accent-blue-signal"
              />
              <span className="truncate">{col.header || col.key}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  ) : null;

  const selectionOrCountBadge =
    !ownSelection && hasSelection && selectedIds.length > 0 ? (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-edge/30 bg-blue-wash px-2.5 py-0.5 text-xs font-medium text-primary-800">
        {selectedIds.length} selected
      </span>
    ) : !onSearchChange ? (
      <span className="text-xs font-normal text-warm-gray tabular-nums">
        {total.toLocaleString("en-IN")} {total === 1 ? "record" : "records"}
      </span>
    ) : null;

  const combinedTools = (
    <>
      {!onSearchChange && (selectionOrCountBadge || toolbarExtra) && (
        <div className="mr-auto flex flex-wrap items-center gap-2">
          {selectionOrCountBadge}
          {toolbarExtra}
        </div>
      )}
      {onSearchChange && (selectionOrCountBadge || toolbarExtra) && (
        <div className="flex flex-wrap items-center gap-2">
          {selectionOrCountBadge}
          {toolbarExtra}
        </div>
      )}
      {tools}
      <div ref={colMenuRef} className="flex items-center gap-2">
        {sortDropdown}
        {columnsDropdown}
        {!flat && viewsDropdown}
      </div>
    </>
  );

  const hasFooter = Boolean((onPageChange || onPageSizeChange || total > 0) && (onPageChange || onPageSizeChange));

  return (
    <div
      className={
        flat
          ? "bg-pure-white"
          : "portal-card rounded-[11px] border border-stone-border bg-pure-white"
      }
    >
      {!hideToolbar && (
        <FilterRegistry.Provider value={registry}>
        <TableToolbar
          search={onSearchChange ? search : undefined}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          tools={combinedTools}
          density={hideDensityToggle ? undefined : density}
          onToggleDensity={hideDensityToggle ? undefined : toggleDensity}
          toolbar={toolbar}
          legend={legend}
          className={flat ? "" : "rounded-t-[11px] px-3"}
        />
        </FilterRegistry.Provider>
      )}

      {/* Scrollable Table Viewport */}
      <div
        ref={scrollRef}
        className={`overflow-x-auto transition-opacity ${
          flat ? "max-h-[60vh] overflow-y-auto" : `${hideToolbar ? "rounded-t-xl" : ""} ${!hasFooter ? "rounded-b-xl" : ""}`
        } ${(isFetching || (loading && data.length > 0)) && !showSkeleton ? "opacity-60" : ""}`}
        aria-busy={isFetching || loading}
      >
        <table className="w-full border-separate border-spacing-0 text-left text-sm tabular-nums">
          <thead>
            <tr>
              {hasSelection && (
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-[3] h-8 w-9 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-center"
                >
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    aria-label="Select all rows"
                    className="size-4 rounded accent-blue-signal"
                  />
                </th>
              )}
              {activeColumns.map((col, colIdx) => {
                const serverKey = col.sortable && onSortChange ? col.sortKey || col.key : undefined;
                const serverActive = Boolean(serverKey) && sortField === serverKey && !localSort;
                const localOk =
                  !serverKey &&
                  allLoaded &&
                  col.sortable !== false &&
                  col.key !== "actions" &&
                  col.key !== "select" &&
                  col.header.trim() !== "";
                const localActive = localOk && localSort?.id === col.key;
                const activeDir = serverActive ? sortDir : localActive ? localSort?.dir : undefined;
                const isRight = col.numeric || col.align === "right";
                const isCenter = col.align === "center";
                const pinFirst = !hasSelection && colIdx === 0;

                const arrow = activeDir ? (
                  activeDir === "desc" ? (
                    <ArrowDown className="size-3 text-blue-signal" strokeWidth={2} />
                  ) : (
                    <ArrowUp className="size-3 text-blue-signal" strokeWidth={2} />
                  )
                ) : (
                  <ArrowUpDown className="size-3 opacity-0 transition-opacity group-hover/th:opacity-50" strokeWidth={1.5} />
                );

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={activeDir ? (activeDir === "desc" ? "descending" : "ascending") : undefined}
                    className={`group/th sticky top-0 z-[2] h-8 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-warm-gray ${
                      pinFirst ? "left-0 z-[3]" : ""
                    } ${isRight ? "text-right" : isCenter ? "text-center" : "text-left"} ${col.headerClassName ?? ""}`}
                  >
                    {serverKey ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalSort(null);
                          onSortChange?.(serverKey);
                        }}
                        className={`inline-flex items-center gap-1 uppercase transition hover:text-ink-black ${
                          isRight ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span>{col.header}</span>
                        {arrow}
                      </button>
                    ) : localOk ? (
                      <button
                        type="button"
                        title="Sort"
                        onClick={() =>
                          setLocalSort({
                            id: col.key,
                            dir: localActive && localSort?.dir === "asc" ? "desc" : "asc",
                          })
                        }
                        className={`inline-flex items-center gap-1 uppercase transition hover:text-ink-black ${
                          isRight ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span>{col.header}</span>
                        {arrow}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody ref={bodyRef}>
            {showSkeleton ? (
              Array.from({ length: Math.min(pageSize, 8) }).map((_, r) => (
                <tr key={`sk-${r}`}>
                  {hasSelection && (
                    <td className={`border-b border-stone-border bg-pure-white ${cellPad}`}>
                      <Skeleton className="mx-auto size-4" />
                    </td>
                  )}
                  {activeColumns.map((col) => (
                    <td key={col.key} className={`border-b border-stone-border bg-pure-white ${cellPad}`}>
                      <Skeleton className="h-4 w-full max-w-36" />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="p-8 text-center">
                  <ErrorState message={error} onRetry={onRetry} bare />
                </td>
              </tr>
            ) : orderedEntries.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="p-8 text-center">
                  <EmptyState title="No records" description={emptyMessage} bare />
                </td>
              </tr>
            ) : (
              orderedEntries.map(({ row, idx, id }) => {
                const isSelected = chosen.includes(id);

                return (
                  <tr
                    key={id}
                    data-row-id={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => e.key === "Enter" && e.target === e.currentTarget && onRowClick(row)
                        : undefined
                    }
                    tabIndex={onRowClick ? 0 : undefined}
                    className={`group ${onRowClick ? "cursor-pointer" : ""} ${rowClassName?.(row) ?? ""}`}
                  >
                    {hasSelection && (
                      <td
                        className={`sticky left-0 z-[1] w-9 border-b border-stone-border px-3 text-center transition-colors ${
                          isSelected ? "bg-primary-50" : "bg-pure-white group-hover:bg-stone-canvas"
                        } ${cellPad}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(id)}
                          aria-label={`Select row ${id}`}
                          className="size-4 rounded accent-blue-signal"
                        />
                      </td>
                    )}
                    {activeColumns.map((col, colIdx) => {
                      const isRight = col.numeric || col.align === "right";
                      const isCenter = col.align === "center";
                      const pinFirst = !hasSelection && colIdx === 0;
                      return (
                        <td
                          key={col.key}
                          data-col-id={col.key}
                          className={`border-b border-stone-border align-middle text-ink-black transition-colors ${
                            isSelected ? "bg-primary-50" : "bg-pure-white group-hover:bg-stone-canvas"
                          } ${pinFirst ? stickyFirst : ""} ${
                            isRight ? "text-right tabular-nums" : isCenter ? "text-center" : "text-left"
                          } ${col.numeric ? "font-mono" : ""} ${cellPad} ${col.cellClassName ?? ""}`}
                        >
                          {col.render
                            ? col.render(row, idx)
                            : String((row as Record<string, unknown>)[col.key] ?? "–")}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>

          {footer && !showSkeleton && !error && orderedEntries.length > 0 && (
            <tfoot className="sticky bottom-0 z-[2] bg-stone-canvas">{footer}</tfoot>
          )}
        </table>
      </div>

      {/* Bottom Pagination Footer */}
      {(hasFooter || (!flat && total > 0)) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-t border-stone-border bg-pure-white py-2 text-xs text-warm-gray ${
            flat ? "" : "rounded-b-[11px] px-3"
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              <span className="font-medium text-ink-black">{from.toLocaleString("en-IN")}</span>–
              <span className="font-medium text-ink-black">{to.toLocaleString("en-IN")}</span> of{" "}
              <span className="font-medium text-ink-black">{total.toLocaleString("en-IN")}</span>
            </span>
            {chosen.length > 0 && (
              <span className="inline-flex items-center gap-2">
                <span className="font-medium text-blue-signal">{chosen.length} selected</span>
                <button type="button" onClick={exportChosen} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-blue-signal hover:underline">
                  <Download className="size-3" aria-hidden="true" /> Export selected
                </button>
              </span>
            )}
            {onPageSizeChange && (
              <label className="flex items-center gap-2">
                <span>Rows</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="h-7 rounded-[10px] border border-stone-muted bg-pure-white px-2 text-xs text-ink-black outline-none focus-visible:border-blue-edge"
                >
                  {PAGE_SIZE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {pageCount > 1 && onPageChange && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                icon={<ChevronLeft className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
              >
                Previous
              </Button>
              <span className="tabular-nums">
                Page <span className="font-medium text-ink-black">{page}</span> of{" "}
                <span className="font-medium text-ink-black">{pageCount.toLocaleString("en-IN")}</span>
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= pageCount}
                onClick={() => onPageChange(page + 1)}
              >
                Next
                <ChevronRight className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
