"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw, Send, Sparkles, Unlink, X } from "lucide-react";
import { Badge, Button, Card, EmptyState, Field, Select, Textarea, type BadgeVariant } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { STYLE_MAX, STYLE_PRESETS, isPresetStyle } from "@/lib/telegram/styles";
import { ChannelConnect } from "@/components/partner/ChannelConnect";

export interface GroupView {
  _id: string;
  title: string;
  username: string | null;
  chatType: "channel" | "group" | "supergroup";
  isPrimary: boolean;
  linkMatched: boolean | null;
  sentCount: number;
  lastSentAt: string | null;
  active: boolean;
  connectedAt: string;
  disconnectedAt: string | null;
  disconnectReason: string | null;
}

export interface DeliveryView {
  _id: string;
  group: string;
  groupActive: boolean;
  original: string;
  preview: string | null;
  unchanged: boolean;
  autoApproved: boolean;
  version: number;
  status: "generating" | "pending_approval" | "sending" | "sent" | "rejected" | "failed" | "expired";
  style: string;
  error: string | null;
  createdAt: string;
  expiresAt: string | null;
  sentAt: string | null;
}

const STATUS: Record<DeliveryView["status"], { label: string; variant: BadgeVariant }> = {
  generating: { label: "Generating", variant: "mute" },
  pending_approval: { label: "Waiting for you", variant: "gold" },
  sending: { label: "Sending", variant: "accent" },
  sent: { label: "Sent", variant: "up" },
  rejected: { label: "Rejected", variant: "mute" },
  failed: { label: "Failed", variant: "down" },
  expired: { label: "Expired", variant: "mute" },
};

const REASONS: Record<string, string> = {
  removed_from_group: "The bot was removed from this channel.",
  disconnected_by_partner: "You disconnected this channel.",
  bot_removed_or_blocked: "The bot can no longer post in this channel.",
  unknown_group: "The bot no longer has access to this channel.",
};

const CUSTOM = "__custom__";
const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function timeLeft(iso: string | null): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expiring now";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

async function post(url: string, body?: object): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok && data.ok === true, data };
}
const errorText = (d: Record<string, unknown>, fallback: string) =>
  (typeof d.message === "string" && d.message) || (typeof d.error === "string" && d.error) || fallback;

export function TelegramClient({
  groups,
  deliveries,
  style,
  autoApprove,
  landingLink,
  expectedUsername,
}: {
  groups: GroupView[];
  deliveries: DeliveryView[];
  style: string;
  autoApprove: boolean;
  landingLink: string;
  expectedUsername: string | null;
}) {
  const router = useRouter();
  const pending = deliveries.filter((d) => d.status === "pending_approval" || d.status === "generating" || d.status === "sending");
  const history = deliveries.filter((d) => !pending.includes(d));

  // Refresh while something is being generated or sent in the background.
  const busy = pending.some((d) => d.status === "generating" || d.status === "sending");
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [busy, router]);

  return (
    <div className="space-y-6">
      <GroupsCard groups={groups} landingLink={landingLink} expectedUsername={expectedUsername} />
      <StyleCard initial={style} autoApprove={autoApprove} />

      <section className="space-y-3">
        <h2 className="font-semibold text-ink">Waiting for approval</h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={<Send className="size-6" aria-hidden />}
            title="Nothing to approve"
            description="Most company messages are posted to your channels automatically. When one needs your approval, it shows up here."
          />
        ) : (
          pending.map((d) => <PendingCard key={d._id} d={d} autoApprove={autoApprove} />)
        )}
      </section>

      <HistoryCard items={history} />
    </div>
  );
}

function GroupsCard({ groups, landingLink, expectedUsername }: { groups: GroupView[]; landingLink: string; expectedUsername: string | null }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [toDisconnect, setToDisconnect] = useState<GroupView | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const active = groups.filter((g) => g.active);
  const inactive = groups.filter((g) => !g.active);
  const primary = active.find((g) => g.isPrimary) ?? null;
  const others = active.filter((g) => !g.isPrimary);
  // Changes whenever a channel is connected, which closes the connect panel.
  const watchKey = active.map((g) => `${g._id}:${g.isPrimary ? 1 : 0}`).join(",");

  const disconnect = async () => {
    if (!toDisconnect) return;
    setDisconnecting(true);
    try {
      const { ok, data } = await post(`/api/partner/telegram/groups/${toDisconnect._id}/disconnect`);
      showToast(ok ? "Channel disconnected." : errorText(data, "Could not disconnect."), ok ? "success" : "error");
      if (ok) router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setDisconnecting(false);
      setToDisconnect(null);
    }
  };

  const row = (g: GroupView) => (
    <li key={g._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium text-ink">{g.title}</span>
          {g.username && <span className="font-mono text-meta text-mute">@{g.username}</span>}
          {g.isPrimary && <Badge variant="accent">Landing page channel</Badge>}
          {g.chatType !== "channel" && <Badge variant="mute">Group (old)</Badge>}
          <Badge variant={g.active ? "up" : "down"}>{g.active ? "Connected" : "Disconnected"}</Badge>
        </div>
        <p className="text-meta text-mute">
          {g.active
            ? `Connected ${fmt(g.connectedAt)} · ${g.sentCount} message${g.sentCount === 1 ? "" : "s"} posted${g.lastSentAt ? ` · last ${fmt(g.lastSentAt)}` : ""}`
            : `${REASONS[g.disconnectReason ?? ""] ?? "Disconnected."}${g.disconnectedAt ? ` (${fmt(g.disconnectedAt)})` : ""}`}
        </p>
        {g.isPrimary && g.linkMatched === false && (
          <p className="text-meta text-down">This is not the channel on your landing page{expectedUsername ? ` (@${expectedUsername})` : ""}. Connect the right one.</p>
        )}
      </div>
      {g.active && (
        <Button variant="ghost" size="sm" onClick={() => setToDisconnect(g)} icon={<Unlink className="size-4" aria-hidden />}>
          Disconnect
        </Button>
      )}
    </li>
  );

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="font-semibold text-ink">Telegram channels</h2>
        <p className="text-cell text-mute">
          Add the bot as an admin of your channel. Company messages are rewritten in your style, use your name, and are posted there.
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-cell font-semibold text-ink">Landing page channel</h3>
            <p className="break-all text-meta text-mute">
              Must be the channel your page links to:{" "}
              <a href={landingLink} target="_blank" rel="noreferrer" className="text-accent">{expectedUsername ? `@${expectedUsername}` : landingLink}</a>
            </p>
          </div>
          {!primary && <ChannelConnect kind="primary" watchKey={watchKey} />}
        </div>
        {primary ? (
          <ul className="divide-y divide-hairline rounded-xl border border-hairline">{row(primary)}</ul>
        ) : (
          <p className="rounded-xl border border-dashed border-hairline p-4 text-cell text-mute">Not connected yet. Connect it first: this is the channel your leads join.</p>
        )}
        {primary && primary.linkMatched === false && <ChannelConnect kind="primary" watchKey={watchKey} label="Connect the right channel" />}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-cell font-semibold text-ink">Other channels</h3>
            <p className="text-meta text-mute">Optional. More channels of yours that should get the same messages.</p>
          </div>
          <ChannelConnect kind="extra" watchKey={watchKey} variant="secondary" label="Add another channel" />
        </div>
        {others.length > 0 && <ul className="divide-y divide-hairline rounded-xl border border-hairline">{others.map(row)}</ul>}
      </section>

      {inactive.length > 0 && (
        <details className="text-cell">
          <summary className="cursor-pointer select-none text-meta font-medium text-mute">Disconnected ({inactive.length})</summary>
          <ul className="mt-2 divide-y divide-hairline rounded-xl border border-hairline">{inactive.map(row)}</ul>
        </details>
      )}

      <ConfirmDialog
        isOpen={!!toDisconnect}
        title="Disconnect this channel?"
        message={`The bot will leave "${toDisconnect?.title ?? ""}" and it will stop receiving messages.`}
        confirmLabel="Disconnect"
        loading={disconnecting}
        onConfirm={disconnect}
        onCancel={() => setToDisconnect(null)}
      />
    </Card>
  );
}

function StyleCard({ initial, autoApprove }: { initial: string; autoApprove: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [choice, setChoice] = useState(isPresetStyle(initial) ? initial : CUSTOM);
  const [custom, setCustom] = useState(isPresetStyle(initial) ? "" : initial);
  const [saving, setSaving] = useState(false);
  const value = choice === CUSTOM ? custom.trim() : choice;
  const dirty = value !== initial;
  const options = useMemo(() => [...STYLE_PRESETS.map((s) => ({ value: s, label: s })), { value: CUSTOM, label: "Custom…" }], []);

  const save = async () => {
    if (!value) return showToast("Describe your style first.", "error");
    setSaving(true);
    try {
      const res = await fetch("/api/partner/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ style: value }) });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      showToast(res.ok && data.ok ? "Style saved. New previews will use it." : data.error ?? "Could not save.", res.ok && data.ok ? "success" : "error");
      if (res.ok && data.ok) router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleAutoApprove = async () => {
    const enabled = !autoApprove;
    setSaving(true);
    try {
      const res = await fetch("/api/partner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramAutoApprove: enabled }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      showToast(
        res.ok && data.ok
          ? enabled
            ? "Auto-approval is on for future messages."
            : "Auto-approval is off. You’ll review each message."
          : data.error ?? "Could not update auto-approval.",
        res.ok && data.ok ? "success" : "error"
      );
      if (res.ok && data.ok) router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-semibold text-ink">Message style</h2>
        <p className="text-cell text-mute">Company messages are rewritten in this style before you see them.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,280px)_1fr] md:items-start">
        <Field label="Style">
          <Select value={choice} options={options} onChange={setChoice} />
        </Field>
        {choice === CUSTOM && (
          <Field label="Describe your style" hint={`${custom.length}/${STYLE_MAX}`}>
            <Textarea
              rows={3}
              maxLength={STYLE_MAX}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="e.g. Hinglish, friendly, lots of emojis, address members as 'family'"
            />
          </Field>
        )}
      </div>
      <Button onClick={save} loading={saving} disabled={!dirty || !value}>
        Save style
      </Button>
      <SelfPreviewCard style={value} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline p-4">
        <div>
          <p className="font-medium text-ink">Auto-approve future previews</p>
          <p className="text-meta text-mute">
            {autoApprove
              ? "On — every message in your style posts to your connected channels automatically."
              : "Off — messages the admin marks for review wait for you here. Messages the admin sends automatically still post right away."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={autoApprove}
            aria-label="Auto-approve future Telegram messages"
            disabled={saving}
            onClick={toggleAutoApprove}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${
              autoApprove ? "bg-accent" : "bg-mute/40"
            }`}
          >
            <span
              className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
                autoApprove ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
          <span className="min-w-7 text-meta font-medium text-ink" aria-hidden="true">
            {autoApprove ? "On" : "Off"}
          </span>
        </div>
      </div>
    </Card>
  );
}

function SelfPreviewCard({ style }: { style: string }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{
    input: string;
    style: string;
    text: string;
    unchanged: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const visiblePreview = preview?.input === text && preview.style === style ? preview : null;

  const createPreview = async () => {
    if (!text.trim() || !style) return;
    setLoading(true);
    try {
      const { ok, data } = await post("/api/partner/telegram/preview", { text, style });
      if (!ok) {
        showToast(errorText(data, "Could not create the preview."), "error");
      } else if (typeof data.text !== "string") {
        showToast("The preview response was invalid. Please try again.", "error");
      } else {
        setPreview({ input: text, style, text: data.text, unchanged: data.unchanged === true });
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-hairline p-4">
      <div>
        <h3 className="font-semibold text-ink">Preview your style</h3>
        <p className="text-meta text-mute">Enter your own sample message to see how it reads in the selected style. This won’t be saved or sent.</p>
      </div>
      <Field label="Your sample message" hint={`${text.length}/4000`}>
        <Textarea
          rows={4}
          maxLength={4000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message you might send to your channel…"
        />
      </Field>
      <Button
        onClick={createPreview}
        loading={loading}
        disabled={!text.trim() || !style}
        icon={<Sparkles className="size-4" aria-hidden />}
      >
        Generate preview
      </Button>
      {visiblePreview && (
        <div className="space-y-2" aria-live="polite">
          <p className="text-meta font-medium text-ink">Preview · {visiblePreview.style}</p>
          <div className="whitespace-pre-wrap break-words rounded-xl border border-hairline bg-bg p-4 text-cell text-ink">
            {visiblePreview.text}
          </div>
          {visiblePreview.unchanged && <p className="text-meta text-mute">Your message already matches this style.</p>}
        </div>
      )}
    </div>
  );
}

function PendingCard({ d, autoApprove }: { d: DeliveryView; autoApprove: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState<"" | "approve" | "regenerate" | "reject">("");

  const act = async (action: "approve" | "regenerate" | "reject", enableAutoApprove = false) => {
    setBusy(action);
    try {
      const { ok, data } = await post(
        `/api/partner/telegram/deliveries/${d._id}/${action}`,
        action === "approve" ? { version: d.version, autoApproveFuture: enableAutoApprove } : undefined
      );
      if (ok) {
        showToast(
          action === "approve"
            ? enableAutoApprove
              ? "Posted. Auto-approval is now on for future previews."
              : "Posted to your channel."
            : action === "regenerate"
              ? "New version ready. Review it before approving."
              : "Message rejected.",
          "success"
        );
      } else {
        showToast(errorText(data, "Something went wrong."), "error");
      }
      router.refresh();
    } catch {
      showToast("Network error. You can try again safely.", "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-ink">{d.group}</span>
          <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge>
        </div>
        <span className="text-meta text-mute">
          {fmt(d.createdAt)}
          {d.status === "pending_approval" && d.expiresAt ? ` · ${timeLeft(d.expiresAt)}` : ""}
        </span>
      </div>

      {d.status === "generating" && !d.preview ? (
        <p className="flex items-center gap-2 text-cell text-mute">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Writing a version in your style…
        </p>
      ) : (
        <div className="whitespace-pre-wrap break-words rounded-xl border border-hairline bg-bg p-4 text-cell text-ink">{d.preview}</div>
      )}

      {d.unchanged && d.status === "pending_approval" && (
        <p className="text-meta text-mute">This preview is the same as the original message.</p>
      )}
      {d.error && d.status !== "generating" && (
        <p className="text-meta text-down">
          {d.status === "sending" ? "The last send attempt did not finish. Retrying is safe: it will not post twice." : "Could not create a new version, so the previous one is kept."}
        </p>
      )}
      {!d.groupActive && <p className="text-meta text-down">This channel is disconnected. Reconnect it to post this message.</p>}

      <details className="text-meta text-mute">
        <summary className="cursor-pointer select-none">Original message · style: {d.style}</summary>
        <p className="mt-2 whitespace-pre-wrap break-words">{d.original}</p>
      </details>

      {d.status === "pending_approval" && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => act("approve")} loading={busy === "approve"} disabled={!!busy || !d.groupActive} icon={<Check className="size-4" aria-hidden />}>
            Approve &amp; post
          </Button>
          {!autoApprove && (
            <Button
              variant="secondary"
              onClick={() => act("approve", true)}
              loading={busy === "approve"}
              disabled={!!busy || !d.groupActive}
            >
              Approve &amp; auto-approve future
            </Button>
          )}
          <Button variant="secondary" onClick={() => act("regenerate")} loading={busy === "regenerate"} disabled={!!busy} icon={<RefreshCw className="size-4" aria-hidden />}>
            Regenerate
          </Button>
          <Button variant="ghost" onClick={() => act("reject")} loading={busy === "reject"} disabled={!!busy} icon={<X className="size-4" aria-hidden />}>
            Reject
          </Button>
        </div>
      )}
      {d.status === "sending" && (
        <Button variant="secondary" onClick={() => act("approve")} loading={busy === "approve"} disabled={!!busy} icon={<Send className="size-4" aria-hidden />}>
          Retry send
        </Button>
      )}
    </Card>
  );
}

function HistoryCard({ items }: { items: DeliveryView[] }) {
  if (items.length === 0) return null;
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-hairline px-5 py-4">
        <h2 className="font-semibold text-ink">History</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-cell">
          <thead className="bg-alt text-meta font-semibold uppercase tracking-wider text-mute">
            <tr>{["Channel", "Message", "Status", "Date"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {items.map((d) => (
              <tr key={d._id} className="align-top">
                <td className="px-4 py-3 font-medium">{d.group}</td>
                <td className="max-w-md px-4 py-3 text-mute">
                  <p className="line-clamp-2 whitespace-pre-wrap break-words">{d.preview ?? d.original}</p>
                  {d.autoApproved && <p className="mt-1 text-meta font-medium text-accent">Auto-approved</p>}
                  {d.status === "failed" && d.error && <p className="mt-1 text-meta text-down">{d.error}</p>}
                </td>
                <td className="px-4 py-3"><Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge></td>
                <td className="whitespace-nowrap px-4 py-3 text-mute">{fmt(d.sentAt ?? d.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
