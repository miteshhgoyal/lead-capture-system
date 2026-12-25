"use client";

import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface DrawerProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** "lg" for detail views that lay fields out in two columns. */
  size?: "md" | "lg";
}

/**
 * Detail and form dialog, centred on the screen (full width sheet on phones).
 * The title and footer stay put; only the content scrolls. The name is kept from when this slid in from the side.
 */
export function Drawer({ isOpen, title, description, onClose, children, footer, size = "md" }: DrawerProps) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    box.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-backdrop backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out] sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[16px] border border-stone-border bg-pure-white text-ink-black shadow-seline-xl outline-none animate-[f-modalin_.2s_ease-out] sm:max-h-full sm:rounded-[16px] ${size === "lg" ? "max-w-3xl" : "max-w-xl"}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-border px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-semibold text-ink-black">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-xs text-warm-gray">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal"
            aria-label="Close"
          >
            <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-stone-border px-5 py-3 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}
