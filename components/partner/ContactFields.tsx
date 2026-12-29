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
    <div className="min-w-0 space-y-1">
      <div className="flex gap-2">
        <select
          aria-label="Country code"
          value={code}
          onChange={(e) => onCode(e.target.value)}
          className="h-8 w-24 shrink-0 rounded-[7px] border border-stone-muted bg-pure-white px-2.5 text-sm text-ink-black outline-none transition focus-visible:border-blue-edge focus-visible:ring-2 focus-visible:ring-blue-signal/30"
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
          className={`h-8 w-full min-w-0 flex-1 rounded-[7px] border bg-pure-white px-3 text-sm text-ink-black outline-none transition placeholder:text-warm-gray focus-visible:ring-2 ${
            check && !check.ok
              ? "border-down focus-visible:border-down focus-visible:ring-down/20"
              : "border-stone-muted focus-visible:border-blue-edge focus-visible:ring-blue-signal/30"
          }`}
        />
      </div>
      {check && !check.ok && <p className="text-xs font-medium text-down">{check.error}</p>}
    </div>
  );
}

/** True when the number is a valid mobile for the code (same rule as the server and the 50cr app). */
export const isValidMobile = (code: string, number: string) => checkMobile(code, number).ok;
