import { Country, State } from "country-state-city";
import { COUNTRIES } from "@/components/landing/country-data";
import { INDIAN_STATES } from "@/lib/validation/lead-client";

const cache = new Map<string, string[]>();

function resolveIsoCode(countryInput: string): string | null {
  const q = countryInput.trim().toLowerCase();
  if (!q || q === "other country" || q === "xx") return null;

  const curated = COUNTRIES.find(
    (c) => c.name.toLowerCase() === q || c.code.toLowerCase() === q
  );
  if (curated) {
    return curated.code === "XX" ? null : curated.code;
  }

  const all = Country.getAllCountries();
  const match = all.find(
    (c) => c.name.toLowerCase() === q || c.isoCode.toLowerCase() === q
  );
  return match ? match.isoCode : null;
}

/**
 * Returns the sorted list of states/provinces/regions for a country name or ISO code.
 * Server-only helper so client bundles never include the full global state dataset.
 */
export function getStatesForCountry(countryInput: string): string[] {
  const key = countryInput.trim().toLowerCase();
  if (!key) return [];
  const cached = cache.get(key);
  if (cached) return cached;

  const isoCode = resolveIsoCode(countryInput);
  if (!isoCode) {
    cache.set(key, []);
    return [];
  }

  if (isoCode === "IN") {
    const list = [...INDIAN_STATES];
    cache.set(key, list);
    return list;
  }

  const raw = State.getStatesOfCountry(isoCode);
  const seen = new Set<string>();
  const list: string[] = [];
  for (const s of raw) {
    const name = s.name.trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      list.push(name);
    }
  }
  list.sort((a, b) => a.localeCompare(b));
  cache.set(key, list);
  return list;
}
