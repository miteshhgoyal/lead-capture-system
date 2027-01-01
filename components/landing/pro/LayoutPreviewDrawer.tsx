"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, Monitor, Shuffle, Smartphone, X } from "lucide-react";
import type { LayoutConfig, SectionKey, ThemeConfig } from "@/lib/page-builder/types";

/** An unpublished change. Previewing it only reads; publishing sends the same values to be saved. */
export type LayoutDraft =
  | { kind: "page"; seed: number }
  | { kind: "style"; styleId: string }
  | { kind: "section"; section: SectionKey; variantId: string };

export function previewUrl(draft: LayoutDraft | null, partnerId?: string): string {
  const q = new URLSearchParams();
  if (partnerId) q.set("partner", partnerId);
  if (draft?.kind === "page") q.set("seed", String(draft.seed));
  if (draft?.kind === "style") q.set("style", draft.styleId);
  if (draft?.kind === "section") {
    q.set("section", draft.section);
    q.set("variant", draft.variantId);
  }
  return `/partner/page-preview?${q}`;
}

const DEVICES = { desktop: 1280, mobile: 390 } as const;
const BTN = "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-hairline bg-card px-4 text-sm font-medium text-ink transition hover:border-accent disabled:opacity-50";

/** The real page at a real screen width, scaled to fit. Sandboxed: no forms, pop-ups or leaving the preview. */
function Frame({ src, width }: { src: string; width: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [loaded, setLoaded] = useState("");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(1, size.w / width);
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-hairline bg-bg" aria-busy={loaded !== src}>
      {scale > 0 ? (
        <iframe
          key={src}
          src={src}
          title="Page preview"
          sandbox="allow-scripts allow-same-origin"
          onLoad={() => setLoaded(src)}
          className={`absolute left-1/2 top-0 border-0 transition-opacity duration-300 ${loaded === src ? "opacity-100" : "opacity-0"}`}
          style={{ width, height: size.h / scale, marginLeft: (-width * scale) / 2, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        />
      ) : null}
      {loaded !== src ? <p role="status" className="absolute inset-0 flex animate-pulse items-center justify-center text-sm text-mute">Loading preview…</p> : null}
    </div>
  );
}

export interface LayoutPreviewDrawerProps {
  title: string;
  description: string;
  draft: LayoutDraft;
  partnerId?: string;
  busy: boolean;
  error?: string | null;
  onPublish: () => void;
  onClose: () => void;
  /** Shows "Try another" when given. */
  onNext?: () => void;
  /** Returns to the previous try. */
  onBack?: () => void;
}

/** Side panel showing a change on the real page before it is saved. Nothing is live until Publish. */
export function LayoutPreviewDrawer({ title, description, draft, partnerId, busy, error, onPublish, onClose, onNext, onBack }: LayoutPreviewDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [side, setSide] = useState<"new" | "current">("new");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);

  const toggle = (on: boolean) => `inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition ${on ? "bg-accent text-accent-ink" : "text-ink hover:bg-bg-alt"}`;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      // Escape closes this panel only, not the edit window under it.
      onKeyDown={(e) => e.key === "Escape" && e.stopPropagation()}
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[920px] bg-transparent p-0 text-ink backdrop:bg-black/50"
    >
      <div className="px-in flex h-full flex-col gap-3 border-l border-hairline bg-card p-4 shadow-[var(--shadow-lg)] sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-semibold">{title}</h2>
            <p className="text-xs text-mute">{description}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close preview" className={`${BTN} w-11 shrink-0 px-0`}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Compare" className="flex rounded-lg border border-hairline p-1">
            <button type="button" aria-pressed={side === "new"} onClick={() => setSide("new")} className={toggle(side === "new")}>New</button>
            <button type="button" aria-pressed={side === "current"} onClick={() => setSide("current")} className={toggle(side === "current")}>Live now</button>
          </div>
          <div role="group" aria-label="Screen size" className="flex rounded-lg border border-hairline p-1">
            <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={toggle(device === "desktop")}>
              <Monitor className="size-4" aria-hidden="true" /> Desktop
            </button>
            <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")} className={toggle(device === "mobile")}>
              <Smartphone className="size-4" aria-hidden="true" /> Phone
            </button>
          </div>
        </div>

        <Frame src={previewUrl(side === "new" ? draft : null, partnerId)} width={DEVICES[device]} />

        {error ? <p role="alert" className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-xs text-down">{error}</p> : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="w-full text-xs text-mute sm:w-auto">Not saved yet. Visitors still see the live page.</p>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {onBack ? (
              <button type="button" onClick={() => { setSide("new"); onBack(); }} disabled={busy} className={BTN}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Previous
              </button>
            ) : null}
            {onNext ? (
              <button type="button" onClick={() => { setSide("new"); onNext(); }} disabled={busy} className={`${BTN} flex-1 sm:flex-none`}>
                <Shuffle className="size-4" aria-hidden="true" /> Try another
              </button>
            ) : null}
            <button type="button" onClick={onPublish} disabled={busy} className={`${BTN} flex-1 border-accent bg-accent! font-semibold text-accent-ink! sm:flex-none`}>
              {busy ? "Publishing…" : "Publish"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

export interface PublishedPage {
  layoutConfig?: LayoutConfig;
  themeConfig?: ThemeConfig;
}

/** Full-page shuffle: look at as many as you like, publish the one on screen. */
export function ShufflePreview({ partnerId, name, onClose, onPublished }: { partnerId?: string; name?: string; onClose: () => void; onPublished: (data: PublishedPage) => void }) {
  const [seeds, setSeeds] = useState(() => [newSeed()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seed = seeds[seeds.length - 1];

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(partnerId ? `/api/admin/partners/${partnerId}/regenerate` : "/api/partner/shuffle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seed }),
      });
      const data = (await res.json()) as PublishedPage & { ok?: boolean; error?: string };
      if (res.ok && data.ok) return onPublished(data);
      setError(data.error ?? "Could not publish this page.");
    } catch {
      setError("Network error. Nothing was published.");
    }
    setBusy(false);
  };

  return (
    <LayoutPreviewDrawer
      title={name ? `Shuffle: ${name}` : "Shuffle your page"}
      description="New layout, copy, theme and section order. Locked sections stay as they are."
      draft={{ kind: "page", seed }}
      partnerId={partnerId}
      busy={busy}
      error={error}
      onPublish={publish}
      onClose={onClose}
      onNext={() => setSeeds((s) => [...s, newSeed()])}
      onBack={seeds.length > 1 ? () => setSeeds((s) => s.slice(0, -1)) : undefined}
    />
  );
}
