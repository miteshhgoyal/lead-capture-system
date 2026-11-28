"use client";

import { COUNTRIES } from "@/components/landing/country-data";

/** Country code select + national number input, side by side (fits 320px). */
export function PhoneInput({
  code,
  number,
  onCode,
  onNumber,
  required,
  id,
}: {
  code: string;
  number: string;
  onCode: (v: string) => void;
  onNumber: (v: string) => void;
  required?: boolean;
  id?: string;
}) {
  // Several countries share a dial code (+1): show each code once.
  const codes = [...new Map(COUNTRIES.map((c) => [c.dialCode, c])).values()];
  return (
    <div className="flex gap-2">
      <select
        aria-label="Country code"
        value={code}
        onChange={(e) => onCode(e.target.value)}
        className="w-28 shrink-0 rounded-xl border border-hairline bg-bg px-2 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      >
        {codes.map((c) => (
          <option key={c.dialCode} value={c.dialCode}>
            {c.code} {c.dialCode}
          </option>
        ))}
      </select>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        value={number}
        onChange={(e) => onNumber(e.target.value.replace(/[^\d\s-]/g, ""))}
        placeholder="98765 43210"
        maxLength={18}
        className="min-w-0 flex-1 rounded-xl border border-hairline bg-bg px-3.5 py-2.5 text-sm text-ink transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    </div>
  );
}
