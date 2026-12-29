"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Shuffle } from "lucide-react";
import { Button, Card } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { PARTNER_PAGE_EDITING } from "@/lib/partner-features";

/** Public link of the partner with copy / open / shuffle-layout actions. */
export function ShareLinkCard({ slug, bare = false }: { slug: string; bare?: boolean }) {
  const router = useRouter();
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
      if (res.ok && data.ok) {
        showToast("Your page has a brand new Pro layout.", "success");
        router.refresh();
      } else {
        showToast(data.error ?? "Could not shuffle.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  const inner = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink-black">Your public page</p>
        <p className="truncate text-xs text-warm-gray">{path}</p>
      </div>

      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
        <Button
          variant="primary"
          size="sm"
          onClick={copy}
          className={`${PARTNER_PAGE_EDITING ? "col-span-2" : ""} w-full sm:w-auto`}
          icon={copied ? <Check className="size-3.5" strokeWidth={2} aria-hidden="true" /> : <Copy className="size-3.5" strokeWidth={1.35} aria-hidden="true" />}
        >
          {copied ? "Copied!" : "Copy link"}
        </Button>
        <a
          href={path}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-[7px] border border-stone-border bg-transparent px-3.5 text-xs font-normal text-ink-black transition hover:border-stone-muted hover:bg-stone-canvas sm:w-auto"
        >
          <ExternalLink className="size-3.5 text-warm-gray" strokeWidth={1.35} aria-hidden="true" />
          Open
        </a>
        {PARTNER_PAGE_EDITING && (
        <Button
          variant="secondary"
          size="sm"
          onClick={shuffle}
          loading={busy}
          className="w-full sm:w-auto"
          icon={<Shuffle className="size-3.5" strokeWidth={1.35} aria-hidden="true" />}
        >
          {busy ? "Shuffling…" : "Shuffle layout"}
        </Button>
        )}
      </div>
    </div>
  );

  return bare ? inner : <Card spotlight>{inner}</Card>;
}
