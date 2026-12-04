"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, HelpCircle, X } from "lucide-react";
import { Button, Input } from "./AdminPrimitives";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message?: string;
  description?: string;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  typeToConfirm?: string;
  confirmPhrase?: string;
  variant?: "danger" | "primary";
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
  onClose?: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  description,
  confirmLabel = "Confirm",
  confirmText,
  cancelLabel = "Cancel",
  typeToConfirm,
  confirmPhrase,
  variant = "danger",
  danger,
  loading = false,
  onConfirm,
  onCancel,
  onClose,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  // React official pattern: adjust state during rendering without useEffect
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setTyped("");
    }
  }

  const handleCancel = useCallback(() => {
    if (onClose) onClose();
    else if (onCancel) onCancel();
  }, [onClose, onCancel]);

  const displayMessage = description ?? message ?? "";
  const finalConfirmLabel = confirmText ?? confirmLabel;
  const finalTypeToConfirm = confirmPhrase ?? typeToConfirm;
  const isDanger = danger !== undefined ? danger : variant === "danger";

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleCancel]);

  if (!isOpen) return null;

  const canConfirm = !finalTypeToConfirm || typed.trim().toLowerCase() === finalTypeToConfirm.toLowerCase();

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-backdrop p-4 backdrop-blur-[2px] animate-[f-fadein_.15s_ease-out]"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-[16px] border border-stone-border bg-pure-white p-6 text-ink-black shadow-seline-xl animate-[f-modalin_.2s_ease-out]"
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-[4px] border ${
              isDanger ? "border-down-border bg-down-bg text-down" : "border-stone-border bg-stone-canvas text-blue-signal"
            }`}
          >
            {isDanger ? (
              <AlertTriangle className="size-5" strokeWidth={1.35} aria-hidden="true" />
            ) : (
              <HelpCircle className="size-5" strokeWidth={1.35} aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="confirm-dialog-title" className="font-display text-[20px] font-normal tracking-[-0.01em] text-ink-black">
              {title}
            </h3>
            {displayMessage && <p className="mt-1.5 text-[14px] leading-[1.64] text-warm-gray">{displayMessage}</p>}
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
          >
            <X className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        </div>

        {finalTypeToConfirm && (
          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-medium text-ink">
              Type <strong className="font-semibold text-down">{finalTypeToConfirm}</strong> to confirm:
            </label>
            <Input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={finalTypeToConfirm}
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="secondary" disabled={loading} onClick={handleCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? "danger" : "primary"}
            disabled={!canConfirm || loading}
            loading={loading}
            onClick={onConfirm}
          >
            {finalConfirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
