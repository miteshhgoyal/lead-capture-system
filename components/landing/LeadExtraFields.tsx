"use client";

import { useEffect, useId, useState } from "react";
import { EXPERIENCE_OPTIONS, INDIAN_STATES } from "@/lib/validation/lead-client";

const statesCache = new Map<string, string[]>([
  ["india", [...INDIAN_STATES]],
  ["other country", []],
]);

/**
 * Fetches states/provinces dynamically from `/api/locations/states` whenever `country` changes.
 * Keyed strictly by selected country (never by phone dial code).
 */
export function useCountryStates(country: string): { states: string[]; loading: boolean } {
  const key = country.trim().toLowerCase();
  const cached = key ? statesCache.get(key) : [];
  const [fetched, setFetched] = useState<{ key: string; states: string[] } | null>(null);

  useEffect(() => {
    if (!key || statesCache.has(key)) return;
    const controller = new AbortController();

    fetch(`/api/locations/states?country=${encodeURIComponent(country.trim())}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { states: [] }))
      .then((data: { states?: unknown }) => {
        const list = Array.isArray(data?.states)
          ? data.states.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          : [];
        statesCache.set(key, list);
        setFetched({ key, states: list });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        statesCache.set(key, []);
        setFetched({ key, states: [] });
      });

    return () => controller.abort();
  }, [country, key]);

  if (!key) return { states: [], loading: false };
  if (cached !== undefined) return { states: cached, loading: false };
  if (fetched?.key === key) return { states: fetched.states, loading: false };
  return { states: [], loading: true };
}

/**
 * State (native `<select>` dropdown populated per selected country) + Trading experience,
 * shared by LeadForm and ProLeadForm.
 */
export function LeadExtraFields({
  states,
  loadingStates = false,
  state,
  experience,
  onState,
  onExperience,
  errors,
  controlClass,
  stateId,
  stateErrorId,
}: {
  states: string[];
  loadingStates?: boolean;
  state: string;
  experience: string;
  onState: (v: string) => void;
  onExperience: (v: string) => void;
  errors: Record<string, string>;
  controlClass: string;
  stateId?: string;
  stateErrorId?: string;
}) {
  const uid = useId();
  const resolvedStateId = stateId ?? `${uid}-state`;
  const resolvedStateErrorId = stateErrorId ?? `${uid}-state-error`;
  const showState = loadingStates || states.length > 0;

  return (
    <>
      {showState && (
        <div>
          <label htmlFor={resolvedStateId} className="mb-1 block text-xs font-semibold text-ink">
            State <span className="text-down" aria-hidden="true">*</span>
          </label>
          <select
            id={resolvedStateId}
            required={!loadingStates && states.length > 0}
            disabled={loadingStates}
            value={loadingStates ? "" : state}
            aria-invalid={Boolean(errors.state) || undefined}
            aria-describedby={errors.state ? resolvedStateErrorId : undefined}
            onChange={(e) => onState(e.target.value)}
            className={controlClass}
          >
            <option value="" disabled>
              {loadingStates ? "Loading states..." : "Select your state"}
            </option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {errors.state && (
            <p id={resolvedStateErrorId} className="mt-1 text-[11px] text-down">
              {errors.state}
            </p>
          )}
        </div>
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
