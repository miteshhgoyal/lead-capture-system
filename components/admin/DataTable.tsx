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
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from "lucide-react";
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
  const [showColMenu, setShowColMenu] = useState(false);
  const colMenuRef = useRef<HTMLDivElement>(null);

  const [localSort, setLocalSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const bodyRef = useRef<HTMLTableSectionElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setShowColMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeColumns = columns.filter((c) => visibleKeys.includes(c.key));
  const hasSelection = Boolean(onSelectionChange && getRowId);
  const allSelected = hasSelection && data.length > 0 && data.every((row) => selectedIds.includes(getRowId!(row)));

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
    if (!onSelectionChange || !getRowId) return;
    if (allSelected) {
      onSelectionChange([]);
    } else {
      const allIds = Array.from(new Set([...selectedIds, ...data.map((r) => getRowId(r))]));
      onSelectionChange(allIds);
    }
  };

  const handleSelectRow = (id: string) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const showSkeleton = loading && data.length === 0;
  const cellPad = density === "compact" ? "px-3 py-1.5 text-xs" : "px-3 py-2.5 text-sm";
  const stickyFirst = "first:sticky first:left-0 first:z-[1]";

  const columnsDropdown = !hideColumnsToggle ? (
    <div ref={colMenuRef} className="relative">
      <button
        type="button"
        onClick={() => setShowColMenu((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-stone-border bg-pure-white px-3 text-xs font-medium text-ink-black transition hover:bg-stone-canvas"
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
    hasSelection && selectedIds.length > 0 ? (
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
      {columnsDropdown}
    </>
  );

  const hasFooter = Boolean((onPageChange || onPageSizeChange || total > 0) && (onPageChange || onPageSizeChange));

  return (
    <div
      className={
        flat
          ? "bg-pure-white"
          : "portal-card rounded-xl border border-stone-border bg-pure-white shadow-seline-md"
      }
    >
      {!hideToolbar && (
        <TableToolbar
          search={onSearchChange ? search : undefined}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          tools={combinedTools}
          density={hideDensityToggle ? undefined : density}
          onToggleDensity={hideDensityToggle ? undefined : toggleDensity}
          toolbar={toolbar}
          legend={legend}
          className={flat ? "" : "rounded-t-[22px] px-4"}
        />
      )}

      {/* Scrollable Table Viewport */}
      <div
        ref={scrollRef}
        className={`overflow-auto cursor-grab transition-opacity ${
          flat ? "max-h-[60vh]" : `max-h-[70vh] ${hideToolbar ? "rounded-t-[22px]" : ""} ${!hasFooter ? "rounded-b-[22px]" : ""}`
        } ${(isFetching || (loading && data.length > 0)) && !showSkeleton ? "opacity-60" : ""}`}
        aria-busy={isFetching || loading}
      >
        <table className="w-full border-separate border-spacing-0 text-left text-sm tabular-nums">
          <thead>
            <tr>
              {hasSelection && (
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-[3] h-10 w-11 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-center"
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
                  <ArrowUpDown className="size-3 opacity-40" strokeWidth={1.5} />
                );

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={activeDir ? (activeDir === "desc" ? "descending" : "ascending") : undefined}
                    className={`sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray ${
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
                        title={total > data.length ? "Sorts the rows on this page" : "Sort"}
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
                    <td className={`border-b border-stone-border bg-pure-white ${cellPad} text-nowrap`}>
                      <Skeleton className="mx-auto size-4" />
                    </td>
                  )}
                  {activeColumns.map((col) => (
                    <td key={col.key} className={`border-b border-stone-border bg-pure-white ${cellPad} text-nowrap`}>
                      <Skeleton className="h-4 w-full max-w-36" />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="p-8 text-center text-nowrap">
                  <ErrorState message={error} onRetry={onRetry} bare />
                </td>
              </tr>
            ) : orderedEntries.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="p-8 text-center text-nowrap">
                  <EmptyState title="No records" description={emptyMessage} bare />
                </td>
              </tr>
            ) : (
              orderedEntries.map(({ row, idx, id }) => {
                const isSelected = selectedIds.includes(id);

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
                        className={`sticky left-0 z-[1] w-11 border-b border-stone-border px-3 text-center transition-colors text-nowrap ${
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
                          className={`border-b border-stone-border text-ink-black transition-colors text-nowrap ${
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
      {hasFooter && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-t border-stone-border bg-pure-white py-3 text-xs text-warm-gray ${
            flat ? "" : "sticky bottom-0 rounded-b-[22px] px-4"
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              <span className="font-medium text-ink-black">{from.toLocaleString("en-IN")}</span>–
              <span className="font-medium text-ink-black">{to.toLocaleString("en-IN")}</span> of{" "}
              <span className="font-medium text-ink-black">{total.toLocaleString("en-IN")}</span>
            </span>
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
