"use client";

import { useState } from "react";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/admin/AdminPrimitives";
import { newChannelToken } from "@/lib/channel-token";

/** The channel being made for one "new partner" form, so trying again finishes it and saving connects it. */
function channelDraft() {
  let draft: { name: string; token: string; link?: string } | null = null;
  return {
    reset: () => void (draft = null),
    tokenFor: (name: string) => (draft?.name === name ? draft : (draft = { name, token: newChannelToken() })).token,
    made: (token: string, link: string) => void (draft?.token === token && (draft.link = link)),
    /** The token to save with the partner, if the form still has the link we made. */
    matching: (link: string) => (draft?.link === link ? draft.token : undefined),
  };
}
export const useChannelDraft = () => useState(channelDraft)[0];

/** "Create channel instantly" next to the Telegram link field. */
export function InstantChannel({ name, email, link, draft, onMade }: { name: string; email: string; link: string; draft: ReturnType<typeof useChannelDraft>; onMade: (link: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState("");

  const create = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Enter the partner's name first.");
    const token = draft.tokenFor(name.trim());
    setBusy(true);
    try {
      const res = await fetch("/api/admin/partners/channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: name.trim(), email: email.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; link?: string; error?: string };
      if (!res.ok || !data.ok || !data.link) return setError(data.error ?? "Could not create the channel.");
      draft.made(token, data.link);
      setMade(data.link);
      onMade(data.link);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {made && made === link ? (
        <p role="status" className="flex items-center gap-2 text-xs font-medium text-ink-black">
          <Check className="size-4 text-up" aria-hidden="true" /> Channel ready with our bot. Save the partner to connect it.
        </p>
      ) : (
        <>
          <Button variant="secondary" size="sm" loading={busy} onClick={create} icon={<Zap className="size-4" strokeWidth={1.5} aria-hidden="true" />}>
            Create channel instantly
          </Button>
          <span className="text-xs text-warm-gray">Or paste the partner&apos;s own channel above.</span>
        </>
      )}
      {error && <p role="alert" className="w-full text-xs font-medium text-down">{error}</p>}
    </div>
  );
}
