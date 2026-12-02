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
      className="scroll-mt-24 rounded-2xl border border-hairline bg-card shadow-card"
    >
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 text-xs leading-relaxed text-mute">{description}</p>}
        </div>
        <div className="space-y-4 lg:col-span-8">{children}</div>
      </div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-hairline bg-bg-alt/40 px-5 py-3.5 sm:px-6 rounded-b-2xl">
          {footer}
        </div>
      )}
    </section>
  );
}
