"use client";

import { type ReactNode } from "react";
import { Rows2, Rows3, Search, X } from "lucide-react";
import { Tooltip } from "@/components/admin/AdminPrimitives";

export interface TableToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  tools?: ReactNode;
  density?: "comfortable" | "compact";
  onToggleDensity?: () => void;
  toolbar?: ReactNode;
  legend?: ReactNode;
  className?: string;
}

/**
 * Shared TableToolbar:
 * Row 1: Search (left) | Tools + Density (right)
 * Row 2: Filter Toolbar (Dropdowns, dates, quick actions)
 * Row 3: Legend (optional)
 * Background: Clean pure white (#ffffff) with 1px stone hairline borders.
 */
export function TableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  tools,
  density,
  onToggleDensity,
  toolbar,
  legend,
  className = "",
}: TableToolbarProps) {
  const hasRow1 = Boolean(onSearchChange || tools || onToggleDensity);
  const hasRow2 = Boolean(toolbar);
  const hasRow3 = Boolean(legend);

  if (!hasRow1 && !hasRow2 && !hasRow3) return null;

  const hasSearchVal = typeof search === "string" && search.length > 0;

  return (
    <div className={`flex flex-col gap-2.5 border-b border-stone-border bg-pure-white py-2.5 ${className}`}>
      {hasRow1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {onSearchChange ? (
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ash-gray"
                strokeWidth={1.35}
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={searchPlaceholder}
                value={search ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-8 w-full rounded-[7px] border border-stone-muted bg-pure-white pl-9 pr-8 text-sm text-ink-black outline-none transition placeholder:text-warm-gray hover:border-ash-gray focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/25"
              />
              {hasSearchVal && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
                >
                  <X className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {tools}
            {onToggleDensity && density && (
              <Tooltip content={density === "compact" ? "Switch to comfortable view" : "Switch to compact view"}>
                <button
                  type="button"
                  onClick={onToggleDensity}
                  aria-label={density === "compact" ? "Comfortable rows" : "Compact rows"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-stone-border bg-pure-white text-ink-black transition hover:bg-stone-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal"
                >
                  {density === "compact" ? (
                    <Rows2 className="size-4" strokeWidth={1.35} aria-hidden="true" />
                  ) : (
                    <Rows3 className="size-4" strokeWidth={1.35} aria-hidden="true" />
                  )}
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      )}

      {hasRow2 && <div>{toolbar}</div>}
      {hasRow3 && <div>{legend}</div>}
    </div>
  );
}
