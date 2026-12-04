"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button, Field, HighlightText, Input } from "@/components/admin/AdminPrimitives";
import { SiteLogo } from "@/components/ui/SiteLogo";

export function PartnerLoginForm() {
  const router = useRouter();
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
    <div className="portal-theme relative flex min-h-screen flex-col items-center justify-center bg-stone-canvas px-4 py-12 font-sans text-ink-black">
      <div className="w-full max-w-sm rounded-[16px] border border-stone-border bg-pure-white p-8 shadow-seline-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <SiteLogo forceLight className="h-8" />
          <span className="mt-4 inline-flex items-center rounded-full border border-stone-border bg-stone-canvas px-3 py-0.5 text-[10px] font-medium uppercase tracking-wider text-warm-gray">
            Partner Portal
          </span>
          <h1 className="mt-4 font-display text-[28px] font-normal leading-[1.2] tracking-[-0.025em] text-ink-black">
            Welcome <HighlightText>back</HighlightText>
          </h1>
          <p className="mt-2 text-[14px] leading-[1.64] text-warm-gray">
            Sign in to see your leads and manage your page
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label="Login ID" required>
            <Input value={loginId} onChange={(e) => setLoginId(e.target.value)} required autoComplete="username" />
          </Field>
          <Field label="Password" required>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && (
            <div role="alert" className="rounded-[6px] border border-down-border bg-down-bg p-3 text-xs font-medium text-down">
              {error}
            </div>
          )}
          <Button type="submit" loading={busy} className="w-full">
            <span>{busy ? "Signing in…" : "Sign in"}</span>
            {!busy && <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-warm-gray">
          New here?{" "}
          <Link href="/partner/join" className="font-medium text-blue-edge hover:underline">
            Become a partner
          </Link>
        </p>
      </div>
    </div>
  );
}
