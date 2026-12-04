"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button, Field, HighlightText, Input } from "@/components/admin/AdminPrimitives";
import { SiteLogo } from "@/components/ui/SiteLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };

      if (res.ok && data.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        if (res.status === 429) {
          setError(data.message ?? "Too many attempts. Please try again later.");
        } else {
          setError(data.message ?? "Invalid email or password.");
        }
      }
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
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-stone-border bg-stone-canvas px-3 py-0.5 text-[10px] font-medium uppercase tracking-wider text-warm-gray">
            <ShieldCheck className="size-3 text-blue-signal" strokeWidth={1.5} aria-hidden="true" />
            Admin Console
          </span>
          <h1 className="mt-4 font-display text-[28px] font-normal leading-[1.2] tracking-[-0.025em] text-ink-black">
            Sign in to <HighlightText>Admin</HighlightText>
          </h1>
          <p className="mt-2 text-[14px] leading-[1.64] text-warm-gray">
            Enter your administrator credentials to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Email Address" required>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@freecourselink.com"
            />
          </Field>

          <Field label="Password" required>
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </Field>

          {error && (
            <div
              role="alert"
              className="rounded-[6px] border border-down-border bg-down-bg p-3 text-xs font-medium text-down"
            >
              {error}
            </div>
          )}

          <Button type="submit" loading={busy} className="w-full">
            <span>{busy ? "Signing in..." : "Sign In"}</span>
            {!busy && <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-warm-gray">Free Course Link · Lead Capture System</p>
      </div>
    </div>
  );
}
