"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Link2, Shuffle } from "lucide-react";
import { Button, Card } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";

/** Public link of the partner with copy / open / shuffle-layout actions. */
export function ShareLinkCard({ slug, bare = false }: { slug: string; bare?: boolean }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const path = `/${slug}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast("Could not copy. Copy the link manually.", "error");
    }
  };

  const shuffle = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/partner/shuffle", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      showToast(res.ok && data.ok ? "Your page has a brand new layout." : data.error ?? "Could not shuffle.", res.ok && data.ok ? "success" : "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  const inner = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
          <Link2 className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mute">Your public link</p>
          <p className="mt-0.5 truncate font-mono text-sm font-medium text-ink">{path}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="soft"
          size="sm"
          onClick={copy}
          icon={copied ? <Check className="size-3.5" strokeWidth={2} aria-hidden="true" /> : <Copy className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
        >
          {copied ? "Copied" : "Copy link"}
        </Button>
        <a
          href={path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline-strong bg-card px-3 text-xs font-medium text-ink shadow-card transition hover:border-primary-300 hover:bg-surface-hover"
        >
          <ExternalLink className="size-3.5 text-mute" strokeWidth={1.5} aria-hidden="true" />
          Open
        </a>
        <Button
          variant="secondary"
          size="sm"
          onClick={shuffle}
          loading={busy}
          icon={<Shuffle className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
        >
          {busy ? "Shuffling…" : "Shuffle layout"}
        </Button>
      </div>
    </div>
  );

  return bare ? inner : <Card>{inner}</Card>;
}
