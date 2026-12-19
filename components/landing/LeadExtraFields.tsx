"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { EXPERIENCE_OPTIONS, INDIAN_STATES } from "@/lib/validation/lead-client";

/**
 * State (searchable, India only) + Trading experience, shared by LeadForm and ProLeadForm.
 * No dependencies: a small accessible combobox (type to filter, ↑/↓, Enter, Esc).
 */
export function LeadExtraFields({
  country,
  state,
  experience,
  onState,
  onExperience,
  errors,
  controlClass,
}: {
  country: string;
  state: string;
  experience: string;
  onState: (v: string) => void;
  onExperience: (v: string) => void;
  errors: Record<string, string>;
  controlClass: string;
}) {
  const uid = useId();
  return (
    <>
      {country === "India" && (
        <StateCombobox id={`${uid}-state`} value={state} onChange={onState} error={errors.state} controlClass={controlClass} />
      )}
      <div>
        <span id={`${uid}-exp-label`} className="mb-1 block text-xs font-semibold text-ink">
          Trading experience <span className="text-down" aria-hidden="true">*</span>
        </span>
        <div role="radiogroup" aria-labelledby={`${uid}-exp-label`} className="grid grid-cols-3 gap-2">
          {EXPERIENCE_OPTIONS.map((opt) => {
            const on = experience === opt;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onExperience(opt)}
                className={`min-h-[42px] rounded-xl border px-2 py-2 text-[11px] font-semibold leading-tight transition sm:text-xs ${
                  on ? "border-accent bg-accent text-accent-ink" : "border-hairline bg-card text-ink hover:border-accent/60"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {errors.experience && <p className="mt-1 text-[11px] text-down">{errors.experience}</p>}
      </div>
    </>
  );
}

function StateCombobox({
  id,
  value,
  onChange,
  error,
  controlClass,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  controlClass: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? INDIAN_STATES.filter((s) => s.toLowerCase().includes(q)) : [...INDIAN_STATES];
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (s: string) => {
    onChange(s);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={wrap} className="relative">
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-ink">
        State <span className="text-down" aria-hidden="true">*</span>
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-mute" aria-hidden="true" />
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-invalid={Boolean(error) || undefined}
          autoComplete="off"
          placeholder={value || "Search your state"}
          value={open ? query : value}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, list.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (list[active]) pick(list[active]);
            } else if (e.key === "Escape") setOpen(false);
          }}
          className={`${controlClass} pl-9 pr-8 ${value && !open ? "placeholder:text-ink" : ""}`}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden="true" />
      </div>
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-hairline bg-card p-1 text-sm shadow-xl"
        >
          {list.length === 0 && <li className="px-3 py-2 text-xs text-mute">No match</li>}
          {list.map((s, i) => (
            <li
              key={s}
              role="option"
              aria-selected={s === value}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-ink ${i === active ? "bg-accent/10" : ""}`}
            >
              <span>{s}</span>
              {s === value && <Check className="size-3.5 text-accent" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1 text-[11px] text-down">{error}</p>}
    </div>
  );
}
