"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

/* ─────────────────────────── Helpers ────────────────────────────────────── */

/** Retained for backwards-compatibility with callers; portal cards no longer use cursor spotlight overlays. */
export function onSpotlightMove(_e: React.PointerEvent<HTMLElement>) {
  /* intentional no-op in redesigned portal */
}

/** Inline blue highlight span: #004fec text on #e4edff pill wash (use once per headline). */
export function HighlightText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`seline-highlight ${className}`}>{children}</span>
  );
}

/** Formats a money string (e.g. "₹1,24,000") with the currency symbol in lighter weight. */
export function FormatCurrency({ value }: { value: ReactNode }) {
  if (typeof value !== "string") return <>{value}</>;
  const match = value.match(/^([₹$€£¥]+)\s*(.+)$/);
  if (!match) return <>{value}</>;
  return (
    <span className="tabular-nums">
      <span className="font-normal text-mute">{match[1]}</span>
      <span>{match[2]}</span>
    </span>
  );
}

/* ─────────────────────────── Button ─────────────────────────────────────── */

export type ButtonVariant = "primary" | "secondary" | "soft" | "danger" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  icon?: ReactNode;
  iconOnly?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  iconOnly = false,
  children,
  className = "",
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] transition duration-150 ease-out active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none cursor-pointer";

  const sizes = {
    sm: iconOnly ? "size-7 p-0 text-xs" : "h-7 px-2.5 text-xs",
    md: iconOnly ? "size-8 p-0 text-sm" : "h-8 px-3 text-sm",
    lg: iconOnly ? "size-9 p-0 text-sm" : "h-9 px-4 text-sm",
    icon: "size-8 p-0 text-sm",
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      "border border-blue-signal bg-blue-signal font-medium text-pure-white enabled:hover:bg-blue-edge enabled:hover:border-blue-edge",
    secondary:
      "border border-stone-border bg-pure-white font-medium text-ink-black enabled:hover:bg-stone-canvas enabled:hover:border-stone-muted",
    soft:
      "border border-transparent bg-blue-signal/10 font-medium text-blue-signal enabled:hover:bg-blue-signal/15",
    danger:
      "border border-down bg-down font-medium text-pure-white shadow-seline-subtle enabled:hover:opacity-90",
    ghost:
      "font-normal text-warm-gray enabled:hover:bg-stone-canvas enabled:hover:text-ink-black",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

/* ─────────────────────────── Badge / Status Pill ────────────────────────── */

export type BadgeVariant = "accent" | "info" | "up" | "warn" | "down" | "mute" | "gold" | "silver" | "bronze";

export function Badge({
  variant = "accent",
  children,
  className = "",
  dot = false,
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  const variants: Record<BadgeVariant, string> = {
    accent: "bg-blue-wash/75 text-primary-800 border border-blue-edge/30 font-medium",
    info: "bg-info-bg text-primary-800 border border-info-border",
    up: "bg-up-bg text-up border border-up-border",
    warn: "bg-warn-bg text-warn border border-warn-border",
    down: "bg-down-bg text-down border border-down-border",
    mute: "bg-stone-canvas text-warm-gray border border-stone-border",
    gold: "bg-warn-bg text-warn border border-warn-border",
    silver: "bg-stone-canvas text-warm-gray border border-stone-border",
    bronze: "bg-stone-canvas text-ink-black border border-stone-muted",
  };

  const dotColors: Record<BadgeVariant, string> = {
    accent: "bg-blue-signal",
    info: "bg-blue-edge",
    up: "bg-up",
    warn: "bg-warn",
    down: "bg-down",
    mute: "bg-ash-gray",
    gold: "bg-warn",
    silver: "bg-warm-gray",
    bronze: "bg-ink-black",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-normal ${variants[variant]} ${className}`}
    >
      {dot && <span className={`size-1.5 rounded-full ${dotColors[variant]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ─────────────────────────── DeltaChip ──────────────────────────────────── */

export function DeltaChip({
  value,
  positive = true,
  className = "",
}: {
  value: string;
  positive?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
        positive
          ? "border-stone-border bg-stone-canvas text-ink-black"
          : "border-down-border bg-down-bg text-down"
      } ${className}`}
    >
      <span
        className={`inline-flex size-4 items-center justify-center rounded-full ${
          positive ? "bg-blue-wash text-blue-edge" : "bg-down/15 text-down"
        }`}
        aria-hidden="true"
      >
        {positive ? (
          <ArrowUpRight className="size-3" strokeWidth={1.75} />
        ) : (
          <ArrowDownRight className="size-3" strokeWidth={1.75} />
        )}
      </span>
      {value}
    </span>
  );
}

/* ─────────────────────────── Card & CardHeader ──────────────────────────── */

export function Card({
  children,
  className = "",
  wash: _wash,
  spotlight: _spotlight,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  wash?: boolean;
  spotlight?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`portal-card rounded-[11px] border border-stone-border bg-pure-white px-4 py-3.5 ${
        onClick ? "cursor-pointer hover:border-stone-muted" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  action,
  className = "",
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold leading-snug text-ink-black">
          {title}
        </h3>
        {description && (
          <p className="mt-0.5 text-xs text-warm-gray">{description}</p>
        )}
      </div>
      {action ? (
        <div className="shrink-0">{action}</div>
      ) : actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-stone-border px-3 py-1 text-xs font-normal text-ink-black transition-colors hover:bg-stone-canvas"
        >
          <span>{actionLabel ?? "View"}</span>
          <ArrowUpRight className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
        </Link>
      ) : onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-stone-border px-3 py-1 text-xs font-normal text-ink-black transition-colors hover:bg-stone-canvas"
        >
          <span>{actionLabel ?? "View"}</span>
          <ArrowUpRight className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/* ─────────────────────────── PageHeader & SectionHeader ─────────────────── */

export function PageHeader({
  title,
  highlight,
  description,
  typed: _typed,
  children,
}: {
  title: string;
  highlight?: string;
  description?: string;
  /** Kept for compatibility; not shown in the minimal header. */
  typed?: string[];
  children?: ReactNode;
}) {
  return (
    <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-ink-black">
          {title}
          {highlight && <span> {highlight}</span>}
        </h1>
        {description && <p className="max-w-2xl text-sm text-warm-gray">{description}</p>}
      </div>
      {children && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{children}</div>}
    </header>
  );
}

export function SectionHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-base font-semibold text-ink-black">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[13px] leading-[1.53] text-warm-gray">{description}</p>
        )}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

/* ─────────────────────────── StatTile (KPI Card) ────────────────────────── */

export function StatTile({
  label,
  value,
  subtext,
  delta,
  tooltip,
  icon,
  href,
  actionLabel = "View",
  onClick,
  active = false,
}: {
  label: string;
  value: ReactNode;
  subtext?: string;
  delta?: { value: string; positive?: boolean };
  tooltip?: string;
  icon?: ReactNode;
  href?: string;
  actionLabel?: string;
  /** Makes the stat a filter for the table below. */
  onClick?: () => void;
  active?: boolean;
}) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium text-warm-gray" title={tooltip ?? label}>
          {label}
        </span>
        {icon && <span className="shrink-0 text-blue-signal [&_svg]:size-3.5">{icon}</span>}
      </span>
      <span className="block truncate text-xl font-bold leading-7 text-ink-black tabular-nums">
        <FormatCurrency value={value} />
      </span>
      {(subtext || delta || href) && (
        <span className="flex flex-wrap items-center gap-x-2 text-[11px]">
          {delta && (
            <span className={`font-semibold tabular-nums ${delta.positive ?? true ? "text-up" : "text-down"}`}>{delta.value}</span>
          )}
          {subtext && <span className="truncate text-warm-gray">{subtext}</span>}
          {href && (
            <Link href={href} className="ml-auto font-semibold text-blue-signal hover:underline">
              {actionLabel}
            </Link>
          )}
        </span>
      )}
    </>
  );
  const cls = `portal-stat block px-3.5 py-2.5 text-left ${active ? "bg-blue-wash" : "bg-pure-white"}`;
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} cursor-pointer hover:bg-blue-wash`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function CountUp({
  value,
  duration = 900,
  formatter,
}: {
  value: number;
  duration?: number;
  formatter?: (n: number) => string;
}) {
  const [disp, setDisp] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || started) return;
    const ob = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStarted(true);
          ob.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let start: number | null = null;
    const from = 0;
    const to = value;
    const step = (ts: number) => {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      const ease = prog === 1 ? 1 : 1 - Math.pow(2, -10 * prog);
      setDisp(Math.round(from + (to - from) * ease));
      if (prog < 1) requestAnimationFrame(step);
    };
    const req = requestAnimationFrame(step);
    return () => cancelAnimationFrame(req);
  }, [started, value, duration]);

  const fmt = formatter ?? ((n: number) => n.toLocaleString());
  return (
    <span ref={ref} className="tabular-nums">
      {fmt(started ? disp : 0)}
    </span>
  );
}

/* ─────────────────────────── Form Field & Inputs ────────────────────────── */

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const errId = useId();
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-medium text-ink">
            {label}
            {required && <span className="ml-0.5 text-down">*</span>}
          </label>
          {hint && <span className="text-xs text-faint">{hint}</span>}
        </div>
      )}
      {children}
      {error && (
        <p id={errId} role="alert" className="text-xs font-medium text-down">
          {error}
        </p>
      )}
    </div>
  );
}

export const controlClass =
  "h-8 w-full portal-card rounded-[7px] border border-stone-border bg-pure-white px-2.5 py-1 text-sm text-ink-black outline-none transition placeholder:text-warm-gray hover:border-ash-gray focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30 disabled:cursor-not-allowed disabled:opacity-50";

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
>(({ className = "", error = false, ...props }, ref) => {
  return (
    <input
      ref={ref}
      aria-invalid={error || undefined}
      className={`${controlClass} ${error ? "border-down focus-visible:border-down focus-visible:ring-down/20" : ""} ${className}`}
      {...props}
    />
  );
});
Input.displayName = "Input";

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  shortcut?: string;
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className = "", shortcut, value, onClear, ...props }, ref) => {
    const hasVal = typeof value === "string" && value.length > 0;
    return (
      <div className={`relative flex items-center ${className}`}>
        <Search className="pointer-events-none absolute left-3 size-4 text-faint" strokeWidth={1.5} aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          className={`${controlClass} pl-9 ${shortcut || hasVal ? "pr-16" : "pr-3"}`}
          {...props}
        />
        <div className="absolute right-2.5 flex items-center gap-1.5">
          {hasVal && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="rounded p-0.5 text-mute hover:bg-bg-alt hover:text-ink"
            >
              <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          {shortcut && !hasVal && (
            <kbd className="hidden rounded border border-hairline bg-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-mute sm:inline-block">
              {shortcut}
            </kbd>
          )}
        </div>
      </div>
    );
  }
);
SearchInput.displayName = "SearchInput";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(({ className = "", error = false, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      aria-invalid={error || undefined}
      className={`w-full portal-card rounded-[7px] border border-stone-border bg-pure-white px-2.5 py-2 text-sm text-ink-black outline-none transition placeholder:text-warm-gray hover:border-ash-gray focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30 disabled:cursor-not-allowed disabled:opacity-50 ${
        error ? "border-down focus-visible:border-down focus-visible:ring-down/20" : ""
      } ${className}`}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export const NativeSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }
>(({ className = "", error = false, children, ...props }, ref) => {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={error || undefined}
        className={`${controlClass} appearance-none pr-8 ${
          error ? "border-down focus-visible:border-down focus-visible:ring-down/20" : ""
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-mute"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </div>
  );
});
NativeSelect.displayName = "NativeSelect";

/* ─────────────────────────── Custom Select ──────────────────────────────── */

export interface SelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

export function Select({
  value,
  options,
  onChange,
  placeholder = "Select...",
  disabled = false,
  className = "",
}: {
  value: string;
  options: SelectOption[];
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open && focusIndex >= 0 && options[focusIndex]) {
        onChange(options[focusIndex].value);
        setOpen(false);
      } else {
        setOpen(!open);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setFocusIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setFocusIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen(!open)}
        onKeyDown={handleKeyDown}
        className="flex h-8 w-full items-center justify-between portal-card rounded-[7px] border border-stone-border bg-pure-white px-3 text-sm text-ink-black transition hover:border-ash-gray focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30 disabled:opacity-50"
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.icon}
          <span className={selected ? "text-ink-black" : "text-warm-gray"}>{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-warm-gray transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          strokeWidth={1.35}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-auto portal-card rounded-xl border border-stone-border bg-pure-white p-1 shadow-seline-xl animate-[f-fadein_.15s_ease-out]"
        >
          {options.map((opt, i) => {
            const isSel = opt.value === value;
            const isFocused = i === focusIndex;
            return (
              <div
                key={opt.value}
                role="option"
                aria-selected={isSel}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex cursor-pointer items-center justify-between rounded-[6px] px-3 py-2 text-sm transition ${
                  isSel
                    ? "bg-blue-wash/55 font-medium text-ink-black"
                    : isFocused
                    ? "bg-stone-canvas text-ink-black"
                    : "text-ink-black hover:bg-stone-canvas"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {opt.icon}
                  <span className="truncate">{opt.label}</span>
                </div>
                {isSel && <Check className="size-4 shrink-0 text-blue-edge" strokeWidth={1.75} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── DatePickerTrigger & DateTimeField ──────────── */

export function DatePickerTrigger({
  value,
  onChange,
  label,
  className = "",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: string }) {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Calendar
        className="pointer-events-none absolute left-3 size-4 text-warm-gray"
        strokeWidth={1.35}
        aria-hidden="true"
      />
      <input
        type="date"
        value={value}
        onChange={onChange}
        aria-label={label}
        className="h-9 portal-card rounded-xl border border-stone-border bg-pure-white pl-9 pr-3 text-xs font-normal text-ink-black outline-none transition hover:border-ash-gray focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30 disabled:opacity-50"
        {...props}
      />
    </div>
  );
}

export function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(localVal: string): string | null {
  if (!localVal) return null;
  const d = new Date(localVal);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export function DateTimeField({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
}) {
  const localVal = toLocalInput(value);
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="space-y-1.5">
      <input
        type="datetime-local"
        value={localVal}
        disabled={disabled}
        onChange={(e) => {
          const iso = fromLocalInput(e.target.value);
          if (iso) onChange(iso);
        }}
        className={controlClass}
      />
      <div className="flex items-center justify-between text-xs text-faint">
        <span>Browser Zone: {tzName}</span>
        <span>Stored UTC: {value ? new Date(value).toISOString() : "Not set"}</span>
      </div>
    </div>
  );
}

/* ─────────────────────────── Checkbox, Radio & Switch ───────────────────── */

export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
  className = "",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
}) {
  return (
    <label
      className={`inline-flex min-h-9 cursor-pointer select-none items-center gap-2.5 text-sm text-ink ${
        disabled ? "cursor-not-allowed opacity-50" : ""
      } ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 rounded border-hairline-strong accent-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500"
        {...props}
      />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Radio({
  checked,
  onChange,
  label,
  disabled = false,
  className = "",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> & {
  checked: boolean;
  onChange: () => void;
  label?: ReactNode;
}) {
  return (
    <label
      className={`inline-flex min-h-9 cursor-pointer select-none items-center gap-2.5 text-sm text-ink ${
        disabled ? "cursor-not-allowed opacity-50" : ""
      } ${className}`}
    >
      <input
        type="radio"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="size-4 border-hairline-strong accent-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500"
        {...props}
      />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (c: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      {(label || description) && (
        <div>
          {label && <span className="block text-sm font-medium text-ink">{label}</span>}
          {description && <span className="block text-xs text-mute">{description}</span>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel ?? label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "border-blue-edge bg-blue-signal" : "border-stone-muted bg-stone-border"
        }`}
      >
        <span
          className={`inline-block size-4 transform rounded-full bg-pure-white shadow-seline-subtle transition-transform duration-150 ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

/* ─────────────────────────── Tabs & SegmentedControl ────────────────────── */

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className = "",
}: {
  value: T;
  onChange: (val: T) => void;
  items: readonly { value: T; label: string; badge?: ReactNode }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex w-fit max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-[9px] border border-stone-border bg-pure-white p-[3px] [scrollbar-width:none] ${className}`}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition-colors ${
              active ? "bg-blue-wash font-semibold text-blue-signal" : "font-medium text-warm-gray hover:text-ink-black"
            }`}
          >
            <span>{item.label}</span>
            {item.badge}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  items,
  className = "",
}: {
  value: T;
  onChange: (val: T) => void;
  items: readonly { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-0.5 rounded-[9px] bg-stone-canvas p-[3px] ${className}`}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`cursor-pointer rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors ${
              active ? "bg-pure-white text-blue-signal ring-1 ring-stone-border" : "text-warm-gray hover:text-ink-black"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* ─────────────────────────── Avatar, Tooltip & Dropdown ─────────────────── */

export function Avatar({
  src,
  name,
  size = "md",
  photo = false,
  className = "",
}: {
  src?: string | null;
  /** A profile picture fills the circle; a logo is shown whole. */
  photo?: boolean;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "size-7 text-xs", md: "size-9 text-xs", lg: "size-11 text-sm" };
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase() || "?";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizes[size]} shrink-0 rounded-full border border-stone-border bg-pure-white ${photo ? "object-cover" : "object-contain p-0.5"} ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sizes[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-stone-border bg-stone-canvas font-medium text-ink-black ${className}`}
    >
      {initials}
    </span>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-soot px-2.5 py-1 text-xs font-normal text-pure-white shadow-seline-md group-hover:block group-focus-within:block"
      >
        {content}
      </span>
    </span>
  );
}

export function Dropdown({
  trigger,
  children,
  align = "right",
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right";
}) {
  // Placed with fixed coordinates, so a scrolling table around the trigger never clips the menu.
  const [at, setAt] = useState<CSSProperties | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [at]);

  const toggle = () => {
    const r = ref.current?.getBoundingClientRect();
    if (at || !r) return setAt(null);
    const up = window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom;
    setAt({
      ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
      ...(align === "right" ? { right: window.innerWidth - r.right } : { left: r.left }),
    });
  };

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={toggle}>{trigger}</div>
      {at && (
        <div
          onClick={() => setAt(null)}
          style={at}
          className="fixed z-50 min-w-48 portal-card rounded-xl border border-stone-border bg-pure-white p-1.5 text-left shadow-seline-xl animate-[f-fadein_.15s_ease-out]"
        >
          {children}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Breadcrumb & Pagination ────────────────────── */

export function Breadcrumb({
  items,
  className = "",
}: {
  items: { label: string; href?: string }[];
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-1.5 text-sm ${className}`}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <span key={`${item.label}-${i}`} className="inline-flex items-center gap-1.5 min-w-0">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-faint" strokeWidth={1.5} aria-hidden="true" />}
            {item.href && !last ? (
              <Link href={item.href} className="truncate font-medium text-mute transition-colors hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span className={`truncate ${last ? "font-semibold text-ink" : "font-medium text-mute"}`}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemLabel = "records",
}: {
  page: number;
  totalPages: number;
  total?: number;
  pageSize?: number;
  onPageChange: (p: number) => void;
  onPageSizeChange?: (size: number) => void;
  itemLabel?: string;
}) {
  const safeTotalPages = Math.max(1, totalPages);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-mute">
      <div className="tabular-nums">
        {total !== undefined && pageSize !== undefined ? (
          <>
            Showing {total === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of{" "}
            <span className="font-medium text-ink">{total.toLocaleString()}</span> {itemLabel}
          </>
        ) : (
          <>
            Page <span className="font-medium text-ink">{page}</span> of{" "}
            <span className="font-medium text-ink">{safeTotalPages}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        {onPageSizeChange && pageSize !== undefined && (
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 portal-card rounded-xl border border-stone-border bg-pure-white px-2 text-xs text-ink-black outline-none focus-visible:border-blue-edge"
            >
              {[10, 20, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            icon={<ChevronLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
          >
            Previous
          </Button>
          <span className="px-2 font-medium text-ink tabular-nums">
            {page} / {safeTotalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= safeTotalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
            <ChevronRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Progress & MultiSegmentProgress ────────────── */

export function Progress({
  value,
  max = 100,
  className = "",
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / (max || 1)) * 100)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-2 w-full overflow-hidden rounded-full bg-stone-border ${className}`}
    >
      <div
        className="h-full rounded-full bg-blue-signal transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function MultiSegmentProgress({
  segments,
  className = "",
}: {
  segments: { label: string; value: number; tone?: "primary" | "primary-light" | "up" | "warn" | "down" | "mute" }[];
  className?: string;
}) {
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  const tones = {
    primary: "bg-blue-signal",
    "primary-light": "bg-blue-wash",
    up: "bg-soot",
    warn: "bg-warm-gray",
    down: "bg-down",
    mute: "bg-stone-muted",
  };
  return (
    <div className={`flex h-2 w-full overflow-hidden rounded-full bg-stone-border/70 ${className}`}>
      {segments.map((seg) => {
        const pct = (seg.value / total) * 100;
        if (pct <= 0) return null;
        return (
          <div
            key={seg.label}
            title={`${seg.label}: ${seg.value}`}
            style={{ width: `${pct}%` }}
            className={`h-full transition-all duration-300 ${tones[seg.tone ?? "primary"]}`}
          />
        );
      })}
    </div>
  );
}

/* ─────────────────────────── UnsavedBar & Modal ─────────────────────────── */

export function UnsavedBar({
  show,
  visible,
  saving,
  onSave,
  onReset,
  onDiscard,
}: {
  show?: boolean;
  visible?: boolean;
  saving: boolean;
  onSave: () => void | Promise<void>;
  onReset?: () => void;
  onDiscard?: () => void;
}) {
  const isVisible = visible ?? show ?? false;
  const handleDiscard = onDiscard ?? onReset;
  if (!isVisible) return null;
  return (
    <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full border border-stone-border bg-pure-white px-5 py-2.5 shadow-seline-xl animate-[f-modalin_.2s_ease-out]">
      <div className="flex items-center gap-4">
        <span className="text-sm font-normal text-ink-black">You have unsaved changes</span>
        <div className="flex items-center gap-2">
          {handleDiscard && (
            <Button variant="ghost" size="sm" disabled={saving} onClick={handleDiscard}>
              Discard
            </Button>
          )}
          <Button variant="primary" size="sm" loading={saving} onClick={onSave}>
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}

const MODAL_WIDTH = { sm: "max-w-[420px]", md: "max-w-[540px]", lg: "max-w-[720px]", xl: "max-w-[940px]" } as const;

export function Modal({
  isOpen,
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
}: {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof MODAL_WIDTH;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-backdrop p-3 animate-[f-fadein_.15s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-xl bg-pure-white text-ink-black shadow-seline-xl animate-[f-modalin_.2s_ease-out] ${MODAL_WIDTH[size]}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-stone-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink-black">{title}</h2>
            {description && <p className="text-xs text-warm-gray">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
          >
            <X className="size-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-border px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export { Drawer } from "./Drawer";

/* ─────────────────────────── EmptyState, ErrorState & Skeleton ──────────── */

export function EmptyState({
  title,
  description,
  action,
  icon,
  bare = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  bare?: boolean;
}) {
  return (
    <div
      className={
        bare
          ? "flex flex-col items-center justify-center px-4 py-5 text-center"
          : "flex flex-col items-center justify-center rounded-[10px] border border-dashed border-stone-muted bg-pure-white px-4 py-7 text-center"
      }
    >
      <div className="mb-2 flex size-8 items-center justify-center portal-icon-chip rounded-lg">
        {icon ?? <FolderOpen className="size-4" strokeWidth={1.25} aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-semibold text-ink-black">{title}</h3>
      {description && <p className="max-w-sm text-sm text-warm-gray">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  bare = false,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  bare?: boolean;
}) {
  return (
    <div
      role="alert"
      className={
        bare
          ? "flex flex-col items-center justify-center px-6 py-10 text-center"
          : "flex flex-col items-center justify-center rounded-[10px] border border-down-border bg-down-bg px-6 py-10 text-center"
      }
    >
      <div className="mb-3 flex size-10 items-center justify-center rounded-[4px] border border-down-border bg-pure-white text-down">
        <AlertCircle className="size-5" strokeWidth={1.25} aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-ink-black">{title}</h3>
      <p className="mt-1 max-w-md text-[14px] leading-[1.64] text-warm-gray">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            icon={<RefreshCw className="size-3.5" strokeWidth={1.35} aria-hidden="true" />}
          >
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`portal-skeleton rounded-[10px] ${className}`} aria-hidden="true" />;
}
