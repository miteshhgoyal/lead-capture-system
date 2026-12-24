"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";

interface Session {
  session: string;
  url: string;
  expiresAt: string;
  expectedUsername: string | null;
}

type Status =
  | { status: "pending"; hint?: string | null }
  | { status: "connected"; channel: { title: string; username: string | null; isPrimary: boolean } | null }
  | { status: "error"; message: string }
  | { status: "expired" };

/**
 * Opens the bot in Telegram. The partner taps Start (so we know their account), picks the channel and
 * confirms; the bot reports it and this component notices (polling the session), then refreshes
 * the page so the onboarding moves on. Nothing has to be posted in the channel.
 */
export function ChannelConnect({
  kind,
  label,
  variant = "primary",
  onConnected,
}: {
  kind: "primary" | "extra";
  /** Kept for callers; connection is detected from the session itself. */
  watchKey?: string;
  label?: string;
  variant?: "primary" | "secondary";
  onConnected?: () => void;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    if (!session) return;
    done.current = false;
    let stopped = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/partner/telegram/connect?session=${encodeURIComponent(session.session)}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as Status & { ok?: boolean };
        if (stopped || !res.ok || !data.ok) return;
        setState(data);
        if (data.status === "connected" && !done.current) {
          done.current = true;
          const c = data.channel;
          showToast(`${c?.title ? `"${c.title}"` : "Channel"} connected.`, "success");
          setSession(null);
          setState(null);
          onConnected?.();
          router.refresh();
        } else if (data.status === "expired") {
          setSession(null);
        }
      } catch {
        /* keep polling */
      }
    };
    void tick();
    const t = setInterval(tick, 3000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [session, router, showToast, onConnected]);

  const start = async () => {
    setBusy(true);
    // Open the tab inside the click so pop-up blockers allow it; point it at Telegram once we have the link.
    const tab = window.open("", "_blank");
    try {
      const res = await fetch("/api/partner/telegram/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Session> & { ok?: boolean; error?: string };
      if (!res.ok || !data.ok || !data.url) {
        tab?.close();
        return showToast(data.error || "Could not open Telegram.", "error");
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = data.url;
      } else window.location.href = data.url;
      setState({ status: "pending" });
      setSession(data as Session);
    } catch {
      tab?.close();
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <Button
        variant={variant}
        onClick={start}
        loading={busy}
        icon={<Link2 className="size-4" strokeWidth={1.5} aria-hidden="true" />}
      >
        {label ?? (kind === "primary" ? "Connect Telegram channel" : "Connect another channel")}
      </Button>
      {session && state?.status === "pending" && (
        <div className="space-y-2 rounded-[10px] border border-blue-edge/30 bg-blue-wash/35 p-3">
          <p className="flex flex-wrap items-center gap-2 text-xs text-ink-black">
            <Loader2 className="size-3.5 animate-spin text-blue-edge" aria-hidden="true" />
            <span>
              In Telegram, tap Start, then &quot;Add to my channel&quot;. Pick {kind === "primary" && session.expectedUsername ? `@${session.expectedUsername}` : "your channel"} and confirm.
            </span>
            <a
              href={session.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-edge hover:underline"
            >
              Open again <ExternalLink className="size-3" strokeWidth={1.35} aria-hidden="true" />
            </a>
          </p>
          {state.hint && (
            <p className="flex items-start gap-2 rounded-[6px] border border-warn-border bg-warn-bg px-2.5 py-1.5 text-xs font-medium text-warn">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{state.hint}</span>
            </p>
          )}
        </div>
      )}
      {session && state?.status === "error" && (
        <p className="flex items-start gap-2 rounded-[10px] border border-down-border bg-down-bg p-3 text-xs font-medium text-down">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>
            {state.message}{" "}
            <a href={session.url} target="_blank" rel="noreferrer" className="font-medium text-blue-edge underline">
              Try again in Telegram
            </a>
          </span>
        </p>
      )}
    </div>
  );
}
