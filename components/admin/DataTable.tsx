"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3 } from "lucide-react";
import { Button, EmptyState, ErrorState, Pagination, Skeleton } from "./AdminPrimitives";

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  render?: (row: T, index?: number) => ReactNode;
  align?: "left" | "center" | "right";
  defaultVisible?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  loading?: boolean;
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
  toolbarExtra?: ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  total,
  page,
  pageSize,
  loading = false,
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
  emptyMessage = "No records found.",
  toolbarExtra,
}: DataTableProps<T>) {
  const [visibleKeys, setVisibleKeys] = useState<string[]>(
    () => columns.filter((c) => c.defaultVisible !== false).map((c) => c.key)
  );
  const [showColMenu, setShowColMenu] = useState(false);
  const colMenuRef = useRef<HTMLDivElement>(null);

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

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-card">
      {/* Table toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3">
        <div className="flex items-center gap-2 text-xs text-mute">
          {hasSelection && selectedIds.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-1 font-semibold text-primary-700">
              {selectedIds.length} selected
            </span>
          ) : (
            <span className="font-medium tabular-nums">
              {total.toLocaleString()} {total === 1 ? "record" : "records"}
            </span>
          )}
          {toolbarExtra}
        </div>

        <div ref={colMenuRef} className="relative">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowColMenu((v) => !v)}
            icon={<Columns3 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
          >
            Columns
          </Button>
          {showColMenu && (
            <div className="absolute right-0 top-full z-30 mt-1.5 w-48 rounded-xl border border-hairline bg-card p-1.5 shadow-popover animate-[f-fadein_.15s_ease-out]">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-faint">
                Toggle columns
              </div>
              {columns.map((col) => (
                <label
                  key={col.key}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-ink transition hover:bg-surface-hover"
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
                    className="size-4 rounded accent-primary-600"
                  />
                  <span className="truncate">{col.header}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-hairline bg-bg-alt/70 text-[11px] font-semibold uppercase tracking-wider text-mute">
            <tr>
              {hasSelection && (
                <th scope="col" className="w-12 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleSelectAll}
                    aria-label="Select all rows"
                    className="size-4 rounded accent-primary-600"
                  />
                </th>
              )}
              {activeColumns.map((col) => {
                const isSorted = sortField === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 whitespace-nowrap ${
                      col.align === "right"
                        ? "text-right"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    } ${col.sortable ? "cursor-pointer select-none transition hover:text-ink" : ""}`}
                    onClick={() => col.sortable && onSortChange?.(col.key)}
                  >
                    <div className={`inline-flex items-center gap-1.5 ${col.align === "right" ? "justify-end" : ""}`}>
                      <span>{col.header}</span>
                      {col.sortable && (
                        <span className={isSorted ? "text-primary-700" : "text-faint"} aria-hidden="true">
                          {isSorted ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="size-3.5" strokeWidth={2} />
                            ) : (
                              <ArrowDown className="size-3.5" strokeWidth={2} />
                            )
                          ) : (
                            <ArrowUpDown className="size-3.5" strokeWidth={1.5} />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="h-12">
                  {hasSelection && (
                    <td className="px-4 py-2.5">
                      <Skeleton className="mx-auto size-4" />
                    </td>
                  )}
                  {activeColumns.map((col) => (
                    <td key={col.key} className="px-4 py-2.5">
                      <Skeleton className="h-4 w-full max-w-[160px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="px-4 py-2">
                  <ErrorState message={error} onRetry={onRetry} bare />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length + (hasSelection ? 1 : 0)} className="px-4 py-2">
                  <EmptyState title="No records" description={emptyMessage} bare />
                </td>
              </tr>
            ) : (
              data.map((row, i) => {
                const id = getRowId ? getRowId(row) : String(i);
                const isSelected = selectedIds.includes(id);

                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick?.(row)}
                    className={`h-12 transition-colors duration-150 ${onRowClick ? "cursor-pointer" : ""} ${
                      isSelected ? "bg-primary-50/70" : "hover:bg-surface-hover"
                    }`}
                  >
                    {hasSelection && (
                      <td className="w-12 px-4 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(id)}
                          aria-label={`Select row ${id}`}
                          className="size-4 rounded accent-primary-600"
                        />
                      </td>
                    )}
                    {activeColumns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 text-ink ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
                        }`}
                      >
                        {col.render
                          ? col.render(row, i)
                          : String((row as Record<string, unknown>)[col.key] ?? "–")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {(onPageChange || onPageSizeChange) && (
        <div className="border-t border-hairline px-5 py-3">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={onPageChange ?? (() => {})}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}
    </div>
  );
}
