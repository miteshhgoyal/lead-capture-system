"use client";

import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { Button, Field, Input, Modal } from "@/components/admin/AdminPrimitives";

/** Readable random password (no 0/O/1/l look-alikes). */
export function generatePassword(length = 12): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/**
 * Admin resets someone's password (partner or sub-admin) when they forget it.
 * After saving, the new credentials stay on screen with a copy button so they can be shared.
 */
export function ResetPasswordModal({
  isOpen,
  who,
  loginLabel = "Login ID",
  initialLoginId,
  editableLoginId = false,
  loginUrl,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  who: string;
  loginLabel?: string;
  initialLoginId: string;
  editableLoginId?: boolean;
  loginUrl: string;
  onClose: () => void;
  /** Return an error message, or null on success. */
  onSubmit: (v: { loginId: string; password: string }) => Promise<string | null>;
}) {
  const [loginId, setLoginId] = useState(initialLoginId);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoginId(initialLoginId);
    setPassword(generatePassword());
    setError("");
    setDone(false);
    setCopied(false);
  }, [isOpen, initialLoginId]);

  const submit = async () => {
    setError("");
    if (editableLoginId && loginId.trim().length < 3) return setError(`${loginLabel} must be at least 3 characters.`);
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setSaving(true);
    try {
      const err = await onSubmit({ loginId: loginId.trim(), password });
      if (err) setError(err);
      else setDone(true);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const shareText = `Login: ${loginUrl}\n${loginLabel}: ${loginId.trim()}\nPassword: ${password}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the text is still visible */
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      title={done ? "Password reset" : `Reset password · ${who}`}
      description={done ? "Share these details with them. They are signed out everywhere until they use the new password." : "Set a new password. Their current sessions end immediately."}
      onClose={onClose}
      footer={
        done ? (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => void copy()} icon={copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}>
              {copied ? "Copied" : "Copy details"}
            </Button>
            <Button onClick={onClose}>Done</Button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={() => void submit()} loading={saving}>Reset password</Button>
          </div>
        )
      }
    >
      {done ? (
        <pre className="whitespace-pre-wrap break-all rounded-lg border border-stone-border bg-stone-canvas p-3 font-mono text-xs text-ink-black">{shareText}</pre>
      ) : (
        <div className="space-y-4">
          <Field label={loginLabel} hint={editableLoginId ? "You can change it too" : undefined}>
            <Input value={loginId} onChange={(e) => setLoginId(e.target.value)} readOnly={!editableLoginId} autoComplete="off" />
          </Field>
          <Field label="New password" hint="At least 8 characters. A random one is filled in for you.">
            <div className="flex gap-2">
              <Input value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="font-mono" />
              <Button type="button" variant="secondary" onClick={() => setPassword(generatePassword())} aria-label="Generate a new password" icon={<RefreshCw className="size-4" aria-hidden="true" />}>
                New
              </Button>
            </div>
          </Field>
          {error && (
            <div role="alert" className="rounded-lg border border-down-border bg-down-bg p-3 text-xs font-medium text-down">
              {error}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
