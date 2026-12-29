"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Calendar, Check, ChevronDown, Search, SlidersHorizontal } from "lucide-react";

export type FilterOption = {
  value: string;
  label: string;
  sublabel?: string;
};

export type SelectFilterDef = {
  kind: "select";
  key: string;
  label: string;
  /** Value treated as "unfiltered". Defaults to "". */
  emptyValue?: string;
  /** Label shown inside the dropdown for the empty/unfiltered choice. Defaults to "All". */
  emptyLabel?: string;
  value: string;
  onChange: (next: string) => void;
  options: FilterOption[];
  searchable?: boolean;
  disabled?: boolean;
  disabledHint?: string;
  section?: "main" | "more";
};

export type DateRangeFilterDef = {
  kind: "daterange";
  key: string;
  label: string;
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  section?: "main" | "more";
};

export type NumberRangeFilterDef = {
  kind: "numberrange";
  key: string;
  label: string;
  prefix?: string;
  min: string;
  max: string;
  onChange: (min: string, max: string) => void;
  presets?: Array<{ label: string; min: string; max: string }>;
  minLabel?: string;
  maxLabel?: string;
  /** Lowest / highest value that can be entered. Out-of-range input shows an error and is not applied. */
  limitMin?: number;
  limitMax?: number;
  section?: "main" | "more";
};

export type UnifiedFilterDef = SelectFilterDef | DateRangeFilterDef | NumberRangeFilterDef;

export interface UnifiedFilterBarProps {
  filters: UnifiedFilterDef[];
  onClearAll?: () => void;
  className?: string;
}

/** Lets the table around the bar read and restore its filters for saved views. */
export const FilterRegistry = createContext<RefObject<UnifiedFilterDef[]> | null>(null);

const MAX_VISIBLE = 7;

function chipColor(text: string): string {
  const t = text.toLowerCase();
  if (/not |inactive|fail|reject|block|disconnect|expired|cancel|error|deleted|disabled/.test(t)) return "#dc2626";
  if (/contacted|pending|paused|partly|setup/.test(t)) return "#b45309";
  if (/new|scheduled|waiting|draft|queued|rewrit|sending|generating|progress/.test(t)) return "#1d5fe0";
  if (/active|joined|sent|live|paid|connected|done|success/.test(t)) return "#15803d";
  return "#586883";
}

/** The status filter as one click per status. */
function StatusChips({ def }: { def: SelectFilterDef }) {
  const empty = def.emptyValue ?? "";
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={def.label}>
      <span className="text-xs text-warm-gray">{def.label}:</span>
      {def.options.filter((o) => o.value !== empty).map((o) => {
        const on = def.value === o.value;
        const c = chipColor(o.label);
        return (
          <button
            key={o.value}
            type="button"
            disabled={def.disabled}
            aria-pressed={on}
            onClick={() => def.onChange(on ? empty : o.value)}
            style={on ? { background: c, borderColor: c, color: "#fff" } : { background: `color-mix(in srgb, ${c} 10%, #fff)`, borderColor: `color-mix(in srgb, ${c} 35%, #fff)`, color: c }}
            className="cursor-pointer rounded-full border px-2.5 py-px text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50"
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shortDateLabel(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function isFilterActive(def: UnifiedFilterDef): boolean {
  if (def.kind === "select") {
    const empty = def.emptyValue ?? "";
    return def.value !== empty;
  }
  if (def.kind === "daterange") {
    return Boolean(def.from || def.to);
  }
  return Boolean(def.min || def.max);
}

function activeDisplayValue(def: UnifiedFilterDef): string {
  if (def.kind === "select") {
    const match = def.options.find((o) => o.value === def.value);
    return match ? match.label : def.value;
  }
  if (def.kind === "daterange") {
    if (def.from && def.to) return `${shortDateLabel(def.from)} – ${shortDateLabel(def.to)}`;
    if (def.from) return `From ${shortDateLabel(def.from)}`;
    if (def.to) return `Until ${shortDateLabel(def.to)}`;
    return "";
  }
  const p = def.prefix ?? "";
  if (def.min && def.max) return `${p}${Number(def.min).toLocaleString("en-IN")} – ${p}${Number(def.max).toLocaleString("en-IN")}`;
  if (def.min) return `≥ ${p}${Number(def.min).toLocaleString("en-IN")}`;
  if (def.max) return `≤ ${p}${Number(def.max).toLocaleString("en-IN")}`;
  return "";
}

function pillClass(active: boolean, open: boolean, disabled?: boolean): string {
  if (disabled) {
    return "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-stone-border bg-stone-canvas px-2.5 text-xs font-medium text-ash-gray cursor-not-allowed";
  }
  if (open) {
    return "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-ink-black bg-pure-white px-2.5 text-xs font-medium text-ink-black ring-1 ring-ink-black/10 transition-colors";
  }
  if (active) {
    return "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-blue-signal bg-blue-wash/60 px-2.5 text-xs font-semibold text-blue-signal transition-colors hover:bg-blue-wash";
  }
  return "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-stone-border bg-pure-white px-2.5 text-xs font-medium text-ink-black/80 transition-colors hover:bg-stone-canvas hover:text-ink-black";
}

/** Two columns on phones; popovers in the right column open leftwards so they stay on screen. */
const PILL_GRID =
  "grid grid-cols-2 gap-1.5 max-sm:[&>div:nth-child(even)>div]:left-auto max-sm:[&>div:nth-child(even)>div]:right-0 sm:flex sm:flex-wrap sm:items-center";

function usePopoverDismiss(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return ref;
}

function SelectFilterPill({
  def,
  open,
  onToggle,
  onClose,
}: {
  def: SelectFilterDef;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const ref = usePopoverDismiss(open, onClose);
  const emptyVal = def.emptyValue ?? "";
  const active = def.value !== emptyVal;
  const activeText = active ? activeDisplayValue(def) : "";
  const showSearch = def.searchable ?? def.options.length > 8;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return def.options;
    return def.options.filter(
      (o) => o.label.toLowerCase().includes(q) || (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [def.options, query]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={def.disabled}
        title={def.disabled ? def.disabledHint : undefined}
        aria-expanded={open}
        onClick={() => {
          setQuery("");
          onToggle();
        }}
        className={pillClass(active, open, def.disabled)}
      >
        <span className="truncate max-w-[170px]">
          {active ? (
            <>
              <span className="font-normal opacity-80">{def.label}: </span>
              <span>{activeText}</span>
            </>
          ) : (
            def.label
          )}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {open && !def.disabled && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-60 max-w-[calc(100vw-2rem)] portal-card rounded-xl border border-stone-border bg-pure-white p-1.5 shadow-seline-md">
          {showSearch && (
            <div className="relative mb-1.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ash-gray" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Filter ${def.label.toLowerCase()}…`}
                autoFocus
                className="h-8 w-full rounded-[6px] border border-stone-border bg-stone-canvas pl-8 pr-2 text-xs text-ink-black outline-none focus:border-blue-edge"
              />
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-0.5">
            <button
              type="button"
              onClick={() => {
                def.onChange(emptyVal);
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-xs transition ${
                !active
                  ? "bg-blue-wash/60 font-medium text-blue-signal"
                  : "text-warm-gray hover:bg-stone-canvas hover:text-ink-black"
              }`}
            >
              <span>{def.emptyLabel ?? `All ${def.label.toLowerCase()}`}</span>
              {!active && <Check className="size-3.5 shrink-0 text-blue-signal" strokeWidth={1.75} aria-hidden="true" />}
            </button>

            {filtered.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-warm-gray">No matches</p>
            ) : (
              filtered.map((opt) => {
                const selected = def.value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      def.onChange(opt.value);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-xs transition ${
                      selected
                        ? "bg-blue-wash/60 font-medium text-blue-signal"
                        : "text-ink-black hover:bg-stone-canvas"
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      <span>{opt.label}</span>
                      {opt.sublabel && <span className="ml-1 text-warm-gray">{opt.sublabel}</span>}
                    </span>
                    {selected && <Check className="size-3.5 shrink-0 text-blue-signal" strokeWidth={1.75} aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DateRangeFilterPill({
  def,
  open,
  onToggle,
  onClose,
}: {
  def: DateRangeFilterDef;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const ref = usePopoverDismiss(open, onClose);
  const active = Boolean(def.from || def.to);
  const summary = activeDisplayValue(def);

  const applyPreset = (days: number | "month") => {
    const end = new Date();
    const start = new Date();
    if (days === "month") {
      start.setDate(1);
    } else if (days > 0) {
      start.setDate(end.getDate() - days);
    }
    def.onChange(isoDate(start), isoDate(end));
    onClose();
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={onToggle} className={pillClass(active, open)}>
        <span className="inline-flex items-center gap-1.5 truncate max-w-[190px]">
          <Calendar className="size-3.5 shrink-0 opacity-65" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">
            {active ? (
              <>
                <span className="font-normal opacity-80">{def.label}: </span>
                <span>{summary}</span>
              </>
            ) : (
              def.label
            )}
          </span>
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-72 portal-card rounded-xl border border-stone-border bg-pure-white p-3 shadow-seline-md space-y-3">
          <div className="flex flex-wrap gap-1">
            {[
              { label: "Today", fn: () => applyPreset(0) },
              { label: "7d", fn: () => applyPreset(6) },
              { label: "30d", fn: () => applyPreset(29) },
              { label: "This month", fn: () => applyPreset("month") },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={p.fn}
                className="rounded-full border border-stone-border bg-stone-canvas px-2.5 py-1 text-[11px] font-medium text-ink-black transition hover:border-blue-edge hover:bg-blue-wash/50 hover:text-blue-signal"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1 text-[11px] font-medium text-warm-gray">
              <span>From</span>
              <input
                type="date"
                value={def.from}
                onChange={(e) => def.onChange(e.target.value, def.to)}
                className="h-8 w-full rounded-[6px] border border-stone-border bg-pure-white px-2 text-xs text-ink-black outline-none focus:border-blue-edge"
              />
            </label>
            <label className="block space-y-1 text-[11px] font-medium text-warm-gray">
              <span>To</span>
              <input
                type="date"
                value={def.to}
                onChange={(e) => def.onChange(def.from, e.target.value)}
                className="h-8 w-full rounded-[6px] border border-stone-border bg-pure-white px-2 text-xs text-ink-black outline-none focus:border-blue-edge"
              />
            </label>
          </div>

          <div className="flex items-center justify-between border-t border-stone-border pt-2">
            {active ? (
              <button
                type="button"
                onClick={() => {
                  def.onChange("", "");
                  onClose();
                }}
                className="text-xs font-medium text-warm-gray hover:text-down"
              >
                Clear dates
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-blue-signal px-3 py-1 text-xs font-medium text-pure-white hover:bg-blue-edge"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Returns why a typed range can't be applied, or "" when it can. Only checked when the filter sets limits. */
function rangeError(def: NumberRangeFilterDef, min: string, max: string): string {
  const { limitMin, limitMax } = def;
  if (limitMin === undefined && limitMax === undefined) return "";
  const lo = limitMin ?? 0;
  const hi = limitMax ?? Infinity;
  const bad = [min, max].some((v) => v !== "" && (!/^\d+$/.test(v) || Number(v) < lo || Number(v) > hi));
  if (bad) return limitMax === undefined ? `Enter ${lo} or more` : `Enter a whole number from ${lo} to ${hi}`;
  if (min && max && Number(min) > Number(max)) return "The lower value can't be above the higher one";
  return "";
}

/** Keeps half-typed values local, so a limited filter never applies an out-of-range number. */
function NumberRangeInputs({ def }: { def: NumberRangeFilterDef }) {
  const [draft, setDraft] = useState<{ min: string; max: string } | null>(null);
  const min = draft?.min ?? def.min;
  const max = draft?.max ?? def.max;
  const error = rangeError(def, min, max);

  const update = (nextMin: string, nextMax: string) => {
    if (rangeError(def, nextMin, nextMax)) {
      setDraft({ min: nextMin, max: nextMax });
      return;
    }
    setDraft(null);
    def.onChange(nextMin, nextMax);
  };

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1 text-[11px] font-medium text-warm-gray">
          <span>{def.minLabel ?? "Min"} {def.prefix ? `(${def.prefix})` : ""}</span>
          <input
            type="number"
            min={def.limitMin ?? 0}
            max={def.limitMax}
            aria-invalid={Boolean(error)}
            inputMode="numeric"
            placeholder={def.limitMin !== undefined ? String(def.limitMin) : "0"}
            value={min}
            onChange={(e) => update(e.target.value, max)}
            className="h-8 w-full rounded-[6px] border border-stone-border bg-pure-white px-2 text-xs text-ink-black tabular-nums outline-none focus:border-blue-edge"
          />
        </label>
        <label className="block space-y-1 text-[11px] font-medium text-warm-gray">
          <span>{def.maxLabel ?? "Max"} {def.prefix ? `(${def.prefix})` : ""}</span>
          <input
            type="number"
            min={def.limitMin ?? 0}
            max={def.limitMax}
            aria-invalid={Boolean(error)}
            inputMode="numeric"
            placeholder={def.limitMax !== undefined ? String(def.limitMax) : "Any"}
            value={max}
            onChange={(e) => update(min, e.target.value)}
            className="h-8 w-full rounded-[6px] border border-stone-border bg-pure-white px-2 text-xs text-ink-black tabular-nums outline-none focus:border-blue-edge"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-[11px] text-down">
          {error}
        </p>
      )}
    </div>
  );
}

function NumberRangeFilterPill({
  def,
  open,
  onToggle,
  onClose,
}: {
  def: NumberRangeFilterDef;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const ref = usePopoverDismiss(open, onClose);
  const active = Boolean(def.min || def.max);
  const summary = activeDisplayValue(def);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={onToggle} className={pillClass(active, open)}>
        <span className="truncate max-w-[190px]">
          {active ? (
            <>
              <span className="font-normal opacity-80">{def.label}: </span>
              <span>{summary}</span>
            </>
          ) : (
            def.label
          )}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-64 portal-card rounded-xl border border-stone-border bg-pure-white p-3 shadow-seline-md space-y-3">
          {def.presets && def.presets.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {def.presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    def.onChange(p.min, p.max);
                    onClose();
                  }}
                  className="rounded-full border border-stone-border bg-stone-canvas px-2.5 py-1 text-[11px] font-medium text-ink-black transition hover:border-blue-edge hover:bg-blue-wash/50 hover:text-blue-signal"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <NumberRangeInputs def={def} />

          <div className="flex items-center justify-between border-t border-stone-border pt-2">
            {active ? (
              <button
                type="button"
                onClick={() => {
                  def.onChange("", "");
                  onClose();
                }}
                className="text-xs font-medium text-warm-gray hover:text-down"
              >
                Clear
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-blue-signal px-3 py-1 text-xs font-medium text-pure-white hover:bg-blue-edge"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * THE ONE UNIFIED FILTER BAR across Admin & Partner tables.
 * Compact h-8 pill dropdowns, expandable "More filters" tinted drawer panel,
 * and removable active filter chips below.
 */
export function UnifiedFilterBar({ filters, onClearAll, className = "" }: UnifiedFilterBarProps) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);

  const registryRef = useContext(FilterRegistry);
  useEffect(() => {
    if (registryRef) registryRef.current = filters;
  });

  const isStatus = (f: UnifiedFilterDef): f is SelectFilterDef => f.kind === "select" && f.key.toLowerCase() === "status";
  const statusDef = filters.find(isStatus);
  // Up to seven on the row (main ones first), the rest under "More filters".
  const ordered = [...filters.filter((f) => f.section !== "more"), ...filters.filter((f) => f.section === "more")].filter((f) => !isStatus(f));
  const mainDefs = ordered.slice(0, MAX_VISIBLE);
  const moreDefs = ordered.slice(MAX_VISIBLE);
  const moreActive = moreDefs.filter(isFilterActive).length;
  const anyActive = filters.some(isFilterActive);

  const clearOne = (def: UnifiedFilterDef) => {
    if (def.kind === "select") {
      def.onChange(def.emptyValue ?? "");
    } else {
      def.onChange("", "");
    }
  };

  const handleClearAll = () => {
    if (onClearAll) {
      onClearAll();
      return;
    }
    filters.forEach(clearOne);
  };

  const renderControl = (def: UnifiedFilterDef) => {
    const isOpen = openKey === def.key;
    const onToggle = () => setOpenKey((prev) => (prev === def.key ? null : def.key));
    const onClose = () => setOpenKey((prev) => (prev === def.key ? null : prev));

    if (def.kind === "select") {
      return <SelectFilterPill key={def.key} def={def} open={isOpen} onToggle={onToggle} onClose={onClose} />;
    }
    if (def.kind === "daterange") {
      return <DateRangeFilterPill key={def.key} def={def} open={isOpen} onToggle={onToggle} onClose={onClose} />;
    }
    return <NumberRangeFilterPill key={def.key} def={def} open={isOpen} onToggle={onToggle} onClose={onClose} />;
  };

  return (
    <div className={`space-y-2 border-t border-stone-border pt-2.5 ${className}`}>
      <div className={PILL_GRID}>
        {mainDefs.map(renderControl)}

        {moreDefs.length > 0 && (
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => {
              setOpenKey(null);
              setMoreOpen((o) => !o);
            }}
            className={
              moreActive > 0
                ? "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-blue-signal bg-blue-wash/60 px-2.5 text-xs font-semibold text-blue-signal transition-colors"
                : moreOpen
                  ? "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-ink-black bg-pure-white px-2.5 text-xs font-medium text-ink-black transition-colors"
                  : "inline-flex h-7 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-stone-border bg-pure-white px-2.5 text-xs font-medium text-ink-black/80 transition-colors hover:bg-stone-canvas hover:text-ink-black"
            }
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="size-3 shrink-0 opacity-65" strokeWidth={1.5} aria-hidden="true" />
              <span>{moreActive > 0 ? `More filters (${moreActive})` : "More filters"}</span>
            </span>
            <ChevronDown
              className={`size-3.5 shrink-0 opacity-60 transition-transform ${moreOpen ? "rotate-180" : ""}`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </button>
        )}
        {anyActive && (
          <button type="button" onClick={handleClearAll} className="h-7 cursor-pointer px-1.5 text-xs font-semibold text-blue-signal hover:underline">
            Clear all
          </button>
        )}
      </div>

      {moreOpen && moreDefs.length > 0 && (
        <div className="rounded-[10px] bg-stone-canvas p-2">
          <div className={PILL_GRID}>{moreDefs.map(renderControl)}</div>
        </div>
      )}

      {statusDef && <StatusChips def={statusDef} />}
    </div>
  );
}
