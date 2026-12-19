"use client";

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";
import { AlertCircle, Check, Info, X } from "lucide-react";

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    nextId.current += 1;
    const id = `toast_${nextId.current}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[9999] flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-center justify-between gap-3 portal-card rounded-xl border border-stone-border bg-pure-white px-4 py-3 text-sm font-normal text-ink-black shadow-seline-xl transition-all animate-[f-modalin_.2s_ease-out]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {t.type === "error" ? (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-down-bg text-down">
                  <AlertCircle className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              ) : t.type === "info" ? (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-wash text-blue-edge">
                  <Info className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              ) : (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-stone-canvas border border-stone-border text-ink-black">
                  <Check className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0 break-words">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="shrink-0 rounded-full p-1 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
              aria-label="Dismiss notification"
            >
              <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
