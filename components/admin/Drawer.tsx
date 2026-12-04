"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface DrawerProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({ isOpen, title, description, onClose, children, footer }: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-backdrop backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="fixed inset-y-0 right-0 flex max-w-full pl-8">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          className="flex w-screen max-w-lg flex-col justify-between overflow-y-auto border-l border-stone-border bg-pure-white p-6 text-ink-black shadow-seline-xl animate-[f-modalin_.2s_ease-out]"
        >
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-stone-border pb-4">
              <div className="min-w-0">
                <h2 id="drawer-title" className="font-display text-[20px] font-normal tracking-[-0.01em] text-ink-black">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-xs text-warm-gray">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-signal"
                aria-label="Close panel"
              >
                <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5">{children}</div>
          </div>
          {footer && (
            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-stone-border pt-4">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
