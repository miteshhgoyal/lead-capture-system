"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Send } from "lucide-react";
import { Button, Card } from "@/components/admin/AdminPrimitives";

const NOT_YET = "We can't see you in the channel yet. Join with the link, then press again. Already a member? Leave the channel and join again with this link.";

/** For a channel we made: the partner joins with their own invite link and is made admin. */
export function ChannelAdminCard({ title, initialInvite }: { title: string; initialInvite: string | null }) {
  const [invite, setInvite] = useState(initialInvite);
  const [admin, setAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  /** They opened the link: look once when they come back to this tab. */
  const opened = useRef(false);
  const asked = useRef(false);

  const ask = useCallback(async (check: boolean) => {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/partner/channel-admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ check }) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; admin?: boolean; invite?: string | null; error?: string };
      if (!res.ok || !data.ok) return setNote(data.error ?? "Something went wrong. Please try again.");
      if (data.admin) return setAdmin(true);
      setInvite(data.invite ?? null);
      if (check) setNote(NOT_YET);
    } catch {
      setNote("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialInvite || asked.current) return;
    asked.current = true;
    void ask(false);
  }, [initialInvite, ask]);

  useEffect(() => {
    const back = () => {
      if (!opened.current) return;
      opened.current = false;
      void ask(true);
    };
    window.addEventListener("focus", back);
    return () => window.removeEventListener("focus", back);
  }, [ask]);

  return (
    <Card className="space-y-3 p-5">
      {admin ? (
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-ink-black">
          <Check className="size-4 text-up" aria-hidden="true" /> You are now an admin of {title}.
        </p>
      ) : (
        <>
          <div>
            <h2 className="text-base font-semibold text-ink-black">Become admin of your channel</h2>
            <p className="text-[13px] text-warm-gray">{title} is ready. Join with your personal link and we make you admin. The link works for one person, so don&apos;t share it.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {invite && (
              <a
                href={invite}
                target="_blank"
                rel="noreferrer"
                onClick={() => (opened.current = true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-signal bg-blue-signal px-4 text-sm font-medium text-pure-white hover:bg-blue-edge"
              >
                <Send className="size-4" strokeWidth={1.5} aria-hidden="true" /> Join my channel <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}
            <Button variant="secondary" onClick={() => ask(Boolean(invite))} loading={busy}>
              {invite ? "I've joined, make me admin" : "Get my invite link"}
            </Button>
          </div>
          {note && <p role="alert" className="text-xs font-medium text-warn">{note}</p>}
        </>
      )}
    </Card>
  );
}
