"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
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
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition duration-150 ease-out active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none cursor-pointer";

  const sizes = {
    sm: iconOnly ? "size-9 p-0 text-xs" : "h-9 px-3 text-xs font-medium",
    md: iconOnly ? "size-10 p-0 text-sm" : "h-10 px-4 text-sm font-medium",
    lg: iconOnly ? "size-11 p-0 text-sm" : "h-11 px-5 text-sm font-semibold",
    icon: "size-10 p-0 text-sm",
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-primary-600 text-white shadow-card enabled:hover:bg-primary-700 enabled:active:bg-primary-800",
    secondary:
      "border border-hairline-strong bg-card text-ink shadow-card enabled:hover:bg-surface-hover enabled:hover:border-primary-300",
    soft:
      "border border-primary-300 bg-primary-100 text-primary-700 font-semibold shadow-card enabled:hover:bg-primary-600 enabled:hover:text-white enabled:hover:border-primary-600",
    danger:
      "bg-down text-white shadow-card enabled:hover:opacity-90",
    ghost:
      "text-mute enabled:hover:bg-bg-alt enabled:hover:text-ink",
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
    accent: "bg-primary-100 text-primary-800 border border-primary-300 font-semibold",
    info: "bg-info-bg text-info border border-info-border",
    up: "bg-up-bg text-up border border-up-border",
    warn: "bg-warn-bg text-warn border border-warn-border",
    down: "bg-down-bg text-down border border-down-border",
    mute: "bg-bg-alt text-mute border border-hairline",
    gold: "bg-warn-bg text-warn border border-warn-border",
    silver: "bg-bg-alt text-mute border border-hairline",
    bronze: "bg-bg-alt text-ink-body border border-hairline-strong",
  };

  const dotColors: Record<BadgeVariant, string> = {
    accent: "bg-primary-600",
    info: "bg-info",
    up: "bg-up",
    warn: "bg-warn",
    down: "bg-down",
    mute: "bg-mute",
    gold: "bg-warn",
    silver: "bg-mute",
    bronze: "bg-ink-body",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}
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
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
        positive ? "bg-up-bg text-up" : "bg-down-bg text-down"
      } ${className}`}
    >
      <span
        className={`inline-flex size-4 items-center justify-center rounded-full ${
          positive ? "bg-up/15" : "bg-down/15"
        }`}
        aria-hidden="true"
      >
        {positive ? (
          <ArrowUpRight className="size-3" strokeWidth={2} />
        ) : (
          <ArrowDownRight className="size-3" strokeWidth={2} />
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
      className={`rounded-2xl border border-hairline bg-card p-5 shadow-card transition-colors duration-150 ${
        onClick ? "cursor-pointer hover:border-hairline-strong" : ""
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
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold tracking-tight text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-mute">{description}</p>}
      </div>
      {action ? (
        <div className="shrink-0">{action}</div>
      ) : actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-mute transition-colors hover:bg-bg-alt hover:text-ink"
        >
          <span>{actionLabel ?? "View"}</span>
          <ArrowUpRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      ) : onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-mute transition-colors hover:bg-bg-alt hover:text-ink"
        >
          <span>{actionLabel ?? "View"}</span>
          <ArrowUpRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/* ─────────────────────────── PageHeader & SectionHeader ─────────────────── */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-mute">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{children}</div>}
    </div>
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
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-mute">{description}</p>}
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
}: {
  label: string;
  value: ReactNode;
  subtext?: string;
  delta?: { value: string; positive?: boolean };
  tooltip?: string;
  icon?: ReactNode;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-hairline bg-card p-5 shadow-card transition-colors duration-150 hover:border-hairline-strong">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white shadow-card">
              {icon}
            </div>
          )}
          <span className="truncate text-xs font-medium text-mute">{label}</span>
        </div>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-mute transition-colors hover:bg-bg-alt hover:text-ink"
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="mt-3 text-[28px] font-semibold leading-tight tracking-tight text-ink tabular-nums sm:text-[32px]">
        <FormatCurrency value={value} />
      </div>

      {(subtext || delta) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          {subtext ? <span className="text-mute">{subtext}</span> : <span />}
          {delta && <DeltaChip value={delta.value} positive={delta.positive ?? true} />}
        </div>
      )}

      {tooltip && (
        <p className="mt-2.5 border-t border-hairline pt-2 text-xs text-faint" title={tooltip}>
          {tooltip}
        </p>
      )}
    </div>
  );
}

/* ─────────────────────────── CountUp ────────────────────────────────────── */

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
  "h-10 w-full rounded-lg border border-hairline-strong bg-card px-3 text-sm text-ink outline-none transition placeholder:text-faint hover:border-primary-300 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-50";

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
      className={`w-full rounded-lg border border-hairline-strong bg-card p-3 text-sm text-ink outline-none transition placeholder:text-faint hover:border-primary-300 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${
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
        className="flex h-10 w-full items-center justify-between rounded-lg border border-hairline-strong bg-card px-3 text-sm text-ink transition hover:border-primary-300 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500/20 disabled:opacity-50"
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.icon}
          <span className={selected ? "text-ink" : "text-faint"}>{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-mute transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-hairline bg-card p-1 shadow-popover animate-[f-fadein_.15s_ease-out]"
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
                className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  isSel
                    ? "bg-primary-100 font-semibold text-primary-800"
                    : isFocused
                    ? "bg-surface-hover text-ink"
                    : "text-ink hover:bg-surface-hover"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {opt.icon}
                  <span className="truncate">{opt.label}</span>
                </div>
                {isSel && <Check className="size-4 shrink-0 text-primary-700" strokeWidth={2} aria-hidden="true" />}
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
        className="pointer-events-none absolute left-3 size-4 text-mute"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <input
        type="date"
        value={value}
        onChange={onChange}
        aria-label={label}
        className="h-10 rounded-lg border border-hairline-strong bg-card pl-9 pr-3 text-xs font-medium text-ink outline-none transition hover:border-primary-300 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500/20 disabled:opacity-50"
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
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-primary-600" : "bg-hairline-strong"
        }`}
      >
        <span
          className={`inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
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
      className={`flex flex-wrap items-center gap-1 border-b border-hairline ${className}`}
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
            className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              active
                ? "text-primary-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-600"
                : "text-mute hover:text-ink"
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
      className={`inline-flex items-center gap-1 rounded-full border border-hairline bg-bg-alt p-1 ${className}`}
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
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? "bg-primary-600 text-white shadow-card font-semibold"
                : "text-mute hover:text-ink"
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
  className = "",
}: {
  src?: string | null;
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
        className={`${sizes[size]} shrink-0 rounded-full border border-hairline bg-card object-contain p-0.5 ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sizes[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-primary-300 bg-primary-100 font-semibold text-primary-800 ${className}`}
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
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-card shadow-popover group-hover:block group-focus-within:block"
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
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className={`absolute top-full z-50 mt-1.5 min-w-48 rounded-xl border border-hairline bg-card p-1.5 shadow-popover animate-[f-fadein_.15s_ease-out] ${
            align === "right" ? "right-0" : "left-0"
          }`}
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
              className="h-8 rounded-lg border border-hairline-strong bg-card px-2 text-xs text-ink outline-none focus-visible:border-primary-600"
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
      className={`h-2 w-full overflow-hidden rounded-full bg-bg-alt ${className}`}
    >
      <div
        className="h-full rounded-full bg-primary-600 transition-[width] duration-300 ease-out"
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
    primary: "bg-primary-600",
    "primary-light": "bg-primary-300",
    up: "bg-up",
    warn: "bg-warn",
    down: "bg-down",
    mute: "bg-hairline-strong",
  };
  return (
    <div className={`flex h-2.5 w-full overflow-hidden rounded-full bg-bg-alt ${className}`}>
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
    <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-hairline-strong bg-card px-5 py-3 shadow-popover animate-[f-modalin_.2s_ease-out]">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-ink">You have unsaved changes</span>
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

export function Modal({
  isOpen,
  title,
  description,
  onClose,
  children,
  footer,
}: {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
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
      className="fixed inset-0 z-50 grid place-items-center bg-backdrop p-4 backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-hairline bg-card p-6 text-ink shadow-popover animate-[f-modalin_.2s_ease-out]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            {description && <p className="mt-1 text-xs text-mute">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-mute transition hover:bg-bg-alt hover:text-ink"
          >
            <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
        {footer && <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-hairline pt-4">{footer}</div>}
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
          ? "flex flex-col items-center justify-center px-6 py-10 text-center"
          : "flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline-strong bg-card px-6 py-12 text-center"
      }
    >
      <div className="mb-3.5 flex size-11 items-center justify-center rounded-xl bg-primary-600 text-white shadow-card">
        {icon ?? <FolderOpen className="size-5" strokeWidth={1.75} aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-mute">{description}</p>}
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
          : "flex flex-col items-center justify-center rounded-2xl border border-down-border bg-down-bg/50 px-6 py-10 text-center"
      }
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-down-bg text-down">
        <AlertCircle className="size-5" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-mute">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            icon={<RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
          >
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`portal-skeleton rounded-lg ${className}`} aria-hidden="true" />;
}
