"use client";

import { COUNTRIES } from "@/components/landing/country-data";
import { checkMobile } from "@/lib/validation/contact";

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
  const check = number.trim() ? checkMobile(code, number) : null;
  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <select
          aria-label="Country code"
          value={code}
          onChange={(e) => onCode(e.target.value)}
          className="h-10 w-28 shrink-0 rounded-lg border border-hairline-strong bg-card px-2.5 text-sm text-ink outline-none transition focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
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
          aria-invalid={check ? !check.ok : undefined}
          className={`h-10 min-w-0 flex-1 rounded-lg border bg-card px-3 text-sm text-ink outline-none transition placeholder:text-faint focus-visible:ring-2 ${
            check && !check.ok
              ? "border-down focus-visible:border-down focus-visible:ring-down/20"
              : "border-hairline-strong focus-visible:border-accent focus-visible:ring-accent/20"
          }`}
        />
      </div>
      {check && !check.ok && <p className="text-xs font-medium text-down">{check.error}</p>}
    </div>
  );
}

/** True when the number is a valid mobile for the code (same rule as the server and the 50cr app). */
export const isValidMobile = (code: string, number: string) => checkMobile(code, number).ok;
