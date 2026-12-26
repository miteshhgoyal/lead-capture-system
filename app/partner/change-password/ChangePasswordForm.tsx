"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Field, HighlightText, Input } from "@/components/admin/AdminPrimitives";
import { PortalAuthLayout } from "@/components/portal/PortalAuthLayout";
import { SiteLogo } from "@/components/ui/SiteLogo";
import { changeDefaultPasswordAction, type ChangePasswordState } from "./actions";

const INITIAL: ChangePasswordState = { error: "" };

export function ChangePasswordForm({ loginId }: { loginId: string }) {
  const [state, formAction, busy] = useActionState(changeDefaultPasswordAction, INITIAL);

  return (
    <PortalAuthLayout
      eyebrow="Partner portal"
      headline="One last"
      highlight="step."
      typed={["Pick a password only you know."]}
      points={["Live leads and earnings dashboard", "Telegram posts written in your style", "Your own landing page, ready to share"]}
    >
      <div className="mb-6 flex flex-col items-center text-center">
        <SiteLogo forceLight className="h-8" />
        <h1 className="mt-4 text-xl font-semibold tracking-[-0.025em] text-ink-black">
          Set your <HighlightText>password</HighlightText>
        </h1>
        <p className="mt-2 text-[14px] leading-[1.64] text-warm-gray">
          You signed in with the default password. Choose your own to open the portal.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        {/* Lets password managers save the new password against the right account. */}
        <input type="text" name="username" autoComplete="username" value={loginId} readOnly hidden />
        <Field label="New password" required hint="At least 8 characters">
          <Input name="password" type="password" required minLength={8} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Confirm new password" required>
          <Input name="confirm" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
        {state.error && (
          <div role="alert" className="rounded-lg border border-down-border bg-down-bg p-3 text-xs font-medium text-down">
            {state.error}
          </div>
        )}
        <Button type="submit" loading={busy} className="w-full">
          <span>{busy ? "Saving…" : "Save and continue"}</span>
          {!busy && <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden="true" />}
        </Button>
      </form>
    </PortalAuthLayout>
  );
}
