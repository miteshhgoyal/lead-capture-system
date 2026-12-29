"use client";

import type { ReactNode } from "react";
import { Field, Switch } from "./AdminPrimitives";

export interface FormFieldProps {
  label: string;
  id?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  error,
  hint,
  required,
  children,
  className = "",
}: FormFieldProps) {
  return (
    <div className={className}>
      <Field label={label} hint={hint} error={error} required={required}>
        {children}
      </Field>
    </div>
  );
}

export function SwitchField({
  label,
  checked,
  onChange,
  hint,
  description,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  hint?: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <Switch
      label={label}
      description={description ?? hint}
      checked={checked}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

/** Phase 4 sectioned form row: title + helper text on the left, fields on the right. */
export function SettingsSection({
  id,
  title,
  description,
  children,
  footer,
}: {
  id?: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-[11px] border border-stone-border bg-pure-white"
    >
      <div className="grid grid-cols-1 gap-3 p-4 lg:grid-cols-12 lg:gap-5">
        <div className="lg:col-span-4">
          <h2 className="text-sm font-semibold text-ink-black">{title}</h2>
          {description && <p className="mt-1 text-xs text-warm-gray">{description}</p>}
        </div>
        <div className="min-w-0 space-y-3 lg:col-span-8">{children}</div>
      </div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 rounded-b-[10px] border-t border-stone-border bg-stone-canvas px-6 py-4">
          {footer}
        </div>
      )}
    </section>
  );
}
