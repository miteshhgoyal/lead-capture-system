"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Send } from "lucide-react";
import { Badge, Button, Card, CardHeader } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import type { BotStatus } from "../lifecycle";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-stone-border py-2.5 text-[13px] first:border-t-0">
      <span className="text-warm-gray">{label}</span>
      <span className="min-w-0 truncate text-right text-ink-black">{children}</span>
    </div>
  );
}

const yes = (ok: boolean, on = "Set", off = "Missing") => <Badge variant={ok ? "up" : "down"}>{ok ? on : off}</Badge>;

/** Admin → Messages → Channels and bots: is the bot running, and is Telegram sending its updates to this site? */
export function BotPanel() {
  const { showToast } = useToast();
  const [s, setS] = useState<BotStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/bot/status", { cache: "no-store" });
      const data = (await res.json()) as { status?: BotStatus };
      setS(data.status ?? null);
    } catch {
      showToast("Could not load the bot status.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const connect = async () => {
    setBusy(true);
    try {
      const res = await fetch("/bot/setup", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; status?: BotStatus; result?: { error?: string } };
      if (data.status) setS(data.status);
      showToast(data.ok ? "Telegram now sends the bot's updates to this site." : data.result?.error ?? "Could not set the webhook.", data.ok ? "success" : "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="space-y-4">
        <CardHeader
          title="Bot"
          description="The Telegram bot runs inside this site. Telegram delivers its messages to /bot/webhook."
          action={
            <Button size="sm" variant="ghost" onClick={load} loading={loading} icon={<RefreshCw className="size-3.5" aria-hidden="true" />}>
              Refresh
            </Button>
          }
        />
        {s && (
          <div>
            <Row label="Bot">{s.username ? `@${s.username}` : "—"}</Row>
            <Row label="BOT_TOKEN">{yes(s.configured)}</Row>
            <Row label="OWNER_ID (owner menu)">{yes(s.ownerSet)}</Row>
            <Row label="GEMINI_API_KEY (rewrites)">{yes(s.geminiSet)}</Row>
            <Row label="Mode">{s.mode}</Row>
            <Row label="Owner groups">{s.ownerGroups}</Row>
            <Row label="Groups waiting for a link">{s.pendingGroups}</Row>
            {s.error && <Row label="Problem">{s.error}</Row>}
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <CardHeader title="Webhook" description="Set automatically when the live site starts. Press Connect if it shows a problem." />
        {s?.webhook ? (
          <div>
            <Row label="Status">{yes(s.webhook.ok, "Connected", "Not connected")}</Row>
            <Row label="Expected">{s.webhook.expected}</Row>
            <Row label="Telegram has">{s.webhook.current ?? "—"}</Row>
            <Row label="Waiting updates">{s.webhook.pending}</Row>
            {s.webhook.lastError && <Row label="Last error">{s.webhook.lastError}</Row>}
          </div>
        ) : (
          <p className="text-[13px] text-warm-gray">{s?.configured === false ? "Set BOT_TOKEN in the server env first." : "—"}</p>
        )}
        <Button size="sm" onClick={connect} loading={busy} disabled={!s?.configured} icon={<Send className="size-3.5" aria-hidden="true" />}>
          Connect webhook to this site
        </Button>
      </Card>
    </div>
  );
}
