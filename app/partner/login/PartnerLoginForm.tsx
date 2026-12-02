"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { Button, Field, Input } from "@/components/admin/AdminPrimitives";
import { SiteLogo } from "@/components/ui/SiteLogo";
import { useThemeMode } from "@/components/theme-mode";

export function PartnerLoginForm() {
  const router = useRouter();
  const { mode, toggle } = useThemeMode();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/partner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: loginId.trim(), password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        router.push("/partner/portal");
        router.refresh();
      } else setError(data.error ?? "Invalid login ID or password.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-theme relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 font-sans text-ink">
      <div className="absolute right-4 top-4">
        <button
          type="button"
          onClick={toggle}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-hairline bg-card text-mute shadow-card transition hover:bg-surface-hover hover:text-ink"
          aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
        >
          {mode === "dark" ? (
            <Sun className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Moon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-hairline bg-card p-7 shadow-card sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <SiteLogo className="h-8" />
          <span className="mt-4 inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary-700">
            Partner Portal
          </span>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-ink">Welcome back</h1>
          <p className="mt-1 text-xs text-mute">Sign in to see your leads and manage your page</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label="Login ID" required>
            <Input value={loginId} onChange={(e) => setLoginId(e.target.value)} required autoComplete="username" />
          </Field>
          <Field label="Password" required>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && (
            <div role="alert" className="rounded-xl border border-down-border bg-down-bg p-3 text-xs font-medium text-down">
              {error}
            </div>
          )}
          <Button type="submit" loading={busy} className="w-full">
            <span>{busy ? "Signing in…" : "Sign in"}</span>
            {!busy && <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-mute">
          New here?{" "}
          <Link href="/partner/join" className="font-semibold text-primary-700 hover:underline">
            Become a partner
          </Link>
        </p>
      </div>
    </div>
  );
}
