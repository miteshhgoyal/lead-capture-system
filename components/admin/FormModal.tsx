"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Tabs } from "@/components/admin/AdminPrimitives";

/**
 * Large centred dialog for long forms: header, tabs and footer stay put, only the content scrolls.
 * Full screen on phones. A click outside does nothing, so a half-filled form is never lost by accident.
 */
export function FormModal<T extends string>({
  isOpen,
  title,
  description,
  leading,
  actions,
  tabs,
  tab,
  onTab,
  onClose,
  footer,
  children,
}: {
  isOpen: boolean;
  title: string;
  description?: ReactNode;
  /** Avatar or icon before the title. */
  leading?: ReactNode;
  /** Shown next to the close button. */
  actions?: ReactNode;
  tabs: readonly { value: T; label: string; badge?: ReactNode }[];
  tab: T;
  onTab: (t: T) => void;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
    // On phones the tab row scrolls sideways: keep the open tab in sight.
    box.current?.querySelector('[role="tab"][aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-backdrop backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out] sm:p-6">
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex h-dvh w-full max-w-4xl flex-col overflow-hidden bg-pure-white text-ink-black shadow-seline-xl outline-none animate-[f-modalin_.2s_ease-out] sm:h-[min(46rem,100%)] sm:rounded-[16px] sm:border sm:border-stone-border"
      >
        <div className="flex shrink-0 items-center gap-3 px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
          {leading}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate text-base font-semibold text-ink-black">
              {title}
            </h2>
            {description && <div className="mt-0.5 truncate text-xs text-warm-gray">{description}</div>}
          </div>
          {actions}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal"
          >
            <X className="size-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <Tabs value={tab} onChange={onTab} items={tabs} className="shrink-0 flex-nowrap! overflow-x-auto overflow-y-hidden px-2 [scrollbar-width:none] sm:px-4 [&>button]:mb-0 [&>button]:shrink-0" />
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6">
          {children}
        </div>
        {footer && <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-stone-border px-4 py-3 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/** One titled block of a form: the explanation on the left, the fields on the right. */
export function FormSection({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-stone-border py-6 last:border-b-0 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
      <div>
        <h3 className="text-sm font-semibold text-ink-black">{title}</h3>
        {description && <p className="mt-1 text-xs leading-relaxed text-warm-gray">{description}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}
