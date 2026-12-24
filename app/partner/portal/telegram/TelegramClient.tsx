"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw, Send, Sparkles, Unlink, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Select,
  Switch,
  Textarea,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { MediaStrip } from "@/components/hub/attachments";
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
  /** Kind of each attached photo or video. */
  media: string[];
  preview: string | null;
  unchanged: boolean;
  autoApproved: boolean;
  version: number;
  status: "generating" | "pending_approval" | "sending" | "sent" | "rejected" | "failed" | "expired" | "deleted";
  style: string;
  error: string | null;
  createdAt: string;
  expiresAt: string | null;
  sentAt: string | null;
}

const STATUS: Record<DeliveryView["status"], { label: string; variant: BadgeVariant }> = {
  generating: { label: "Generating", variant: "mute" },
  pending_approval: { label: "Waiting for you", variant: "warn" },
  sending: { label: "Sending", variant: "accent" },
  sent: { label: "Sent", variant: "up" },
  rejected: { label: "Rejected", variant: "mute" },
  failed: { label: "Failed", variant: "down" },
  expired: { label: "Expired", variant: "mute" },
  deleted: { label: "Deleted", variant: "mute" },
};

const REASONS: Record<string, string> = {
  removed_from_group: "The bot was removed from this channel.",
  disconnected_by_partner: "You disconnected this channel.",
  disconnected_by_admin: "The admin disconnected this channel.",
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

  const busy = pending.some((d) => d.status === "generating" || d.status === "sending");
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [busy, router]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <GroupsCard groups={groups} landingLink={landingLink} expectedUsername={expectedUsername} />
        </div>
        <div className="lg:col-span-6">
          <StyleCard initial={style} autoApprove={autoApprove} />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-ink-black">Waiting for approval</h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={<Send className="size-5" strokeWidth={1.5} aria-hidden="true" />}
            title="Nothing to approve"
            description="Most company messages are posted to your channels automatically. When one needs your approval, it shows up here."
          />
        ) : (
          <div className="space-y-4">
            {pending.map((d) => (
              <PendingCard key={d._id} d={d} autoApprove={autoApprove} />
            ))}
          </div>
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
  const [forceTarget, setForceTarget] = useState<GroupView | null>(null);
  const active = groups.filter((g) => g.active);
  const inactive = groups.filter((g) => !g.active);
  const primary = active.find((g) => g.isPrimary) ?? null;
  const others = active.filter((g) => !g.isPrimary);
  const watchKey = active.map((g) => `${g._id}:${g.isPrimary ? 1 : 0}`).join(",");

  const disconnect = async (g: GroupView | null, force = false) => {
    if (!g) return;
    setDisconnecting(true);
    try {
      const { ok, data } = await post(`/api/partner/telegram/groups/${g._id}/disconnect`, { force });
      if (ok) {
        showToast(data.botLeft === false ? "Channel disconnected. Remove the bot from the channel in Telegram too." : "Channel disconnected.", "success");
        setForceTarget(null);
        router.refresh();
      } else if (data.error === "leave_failed" && !force) {
        setForceTarget(g); // Telegram didn't answer: ask before disconnecting anyway
      } else {
        showToast(errorText(data, "Could not disconnect."), "error");
        setForceTarget(null);
        if (data.error === "not_found") router.refresh();
      }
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
          {g.username && <span className="font-mono text-xs text-mute">@{g.username}</span>}
          {g.isPrimary && <Badge variant="accent">Landing page channel</Badge>}
          {g.chatType !== "channel" && <Badge variant="mute">Group (old)</Badge>}
          <Badge variant={g.active ? "up" : "down"} dot>{g.active ? "Connected" : "Disconnected"}</Badge>
        </div>
        <p className="mt-1 text-xs text-mute">
          {g.active
            ? `Connected ${fmt(g.connectedAt)} · ${g.sentCount} message${g.sentCount === 1 ? "" : "s"} posted${g.lastSentAt ? ` · last ${fmt(g.lastSentAt)}` : ""}`
            : `${REASONS[g.disconnectReason ?? ""] ?? "Disconnected."}${g.disconnectedAt ? ` (${fmt(g.disconnectedAt)})` : ""}`}
        </p>
        {g.isPrimary && g.linkMatched === false && (
          <p className="mt-1 text-xs font-medium text-down">
            This is not the channel on your landing page{expectedUsername ? ` (@${expectedUsername})` : ""}. Connect the right one.
          </p>
        )}
      </div>
      {g.active && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setToDisconnect(g)}
          icon={<Unlink className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
        >
          Disconnect
        </Button>
      )}
    </li>
  );

  return (
    <Card className="h-full space-y-5">
      <CardHeader
        title="Telegram channels"
        description="Add the bot as an admin of your channel. Company messages are rewritten in your style, use your name, and are posted there."
      />

      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ink">Landing page channel</h3>
            <p className="break-all text-xs text-warm-gray">
              Must be the channel your page links to:{" "}
              {landingLink ? (
                <a href={landingLink} target="_blank" rel="noreferrer" className="font-medium text-blue-edge hover:underline">
                  {expectedUsername ? `@${expectedUsername}` : landingLink}
                </a>
              ) : (
                <Link href="/partner/portal/my-page" className="font-medium text-blue-edge hover:underline">
                  add your channel link on My Page
                </Link>
              )}
            </p>
          </div>
          {!primary && <ChannelConnect kind="primary" watchKey={watchKey} />}
        </div>
        {primary ? (
          <ul className="divide-y divide-stone-border rounded-[10px] border border-stone-border bg-stone-canvas">{row(primary)}</ul>
        ) : (
          <p className="rounded-[6px] border border-stone-border bg-stone-canvas px-4 py-3 text-sm text-warm-gray">
            Not connected yet. Connect it first: this is the channel your leads join.
          </p>
        )}
        {primary && primary.linkMatched === false && <ChannelConnect kind="primary" watchKey={watchKey} label="Connect the right channel" />}
      </section>

      <section className="space-y-3 border-t border-stone-border pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-ink-black">Other channels</h3>
            <p className="text-xs text-warm-gray">Optional. More channels of yours that should get the same messages.</p>
          </div>
          <ChannelConnect kind="extra" watchKey={watchKey} variant="secondary" label="Add another channel" />
        </div>
        {others.length > 0 && <ul className="divide-y divide-stone-border rounded-[10px] border border-stone-border bg-stone-canvas">{others.map(row)}</ul>}
      </section>

      {inactive.length > 0 && (
        <details className="border-t border-stone-border pt-3 text-sm">
          <summary className="cursor-pointer select-none text-xs font-medium text-warm-gray">Disconnected ({inactive.length})</summary>
          <ul className="mt-2 divide-y divide-stone-border rounded-[10px] border border-stone-border bg-stone-canvas">{inactive.map(row)}</ul>
        </details>
      )}

      <ConfirmDialog
        isOpen={!!toDisconnect}
        title="Disconnect this channel?"
        message={`The bot will leave "${toDisconnect?.title ?? ""}" and it will stop receiving messages.${toDisconnect?.isPrimary ? " This is your landing page channel: company updates stop posting there until you connect it again." : ""}`}
        confirmLabel="Disconnect"
        loading={disconnecting}
        onConfirm={() => void disconnect(toDisconnect)}
        onCancel={() => setToDisconnect(null)}
      />
      <ConfirmDialog
        isOpen={!!forceTarget}
        title="Telegram didn't respond"
        message={`We couldn't confirm the bot left "${forceTarget?.title ?? ""}". Disconnect it anyway? Messages stop right away; remove the bot from the channel in Telegram to finish.`}
        confirmLabel="Disconnect anyway"
        loading={disconnecting}
        onConfirm={() => void disconnect(forceTarget, true)}
        onCancel={() => setForceTarget(null)}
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
    <Card className="h-full space-y-4">
      <CardHeader
        title="Message style"
        description="Company messages are rewritten in this style before you see them."
      />

      <div className="space-y-4">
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
              placeholder="e.g. Hinglish, friendly, address members as 'family'"
            />
          </Field>
        )}
        <Button size="sm" onClick={save} loading={saving} disabled={!dirty || !value}>
          Save style
        </Button>
      </div>

      <SelfPreviewCard style={value} />

      <div className="rounded-[10px] border border-stone-border bg-stone-canvas p-4">
        <Switch
          label="Auto-approve future previews"
          description={
            autoApprove
              ? "On — every message in your style posts to your connected channels automatically."
              : "Off — messages the admin marks for review wait for you here. Auto-sent messages still post right away."
          }
          checked={autoApprove}
          disabled={saving}
          onChange={toggleAutoApprove}
          ariaLabel="Auto-approve future Telegram messages"
        />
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
    <div className="space-y-3 rounded-[10px] border border-stone-border bg-stone-canvas p-4">
      <div>
        <h3 className="text-sm font-medium text-ink-black">Preview your style</h3>
        <p className="text-xs text-warm-gray">Test a sample message to see how it reads in the selected style. Never saved or sent.</p>
      </div>
      <Field label="Your sample message" hint={`${text.length}/4000`}>
        <Textarea
          rows={3}
          maxLength={4000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message you might send to your channel…"
        />
      </Field>
      <Button
        variant="soft"
        size="sm"
        onClick={createPreview}
        loading={loading}
        disabled={!text.trim() || !style}
        icon={<Sparkles className="size-3.5" strokeWidth={1.35} aria-hidden="true" />}
      >
        Generate preview
      </Button>
      {visiblePreview && (
        <div className="space-y-2" aria-live="polite">
          <p className="text-xs font-medium text-ink-black">Preview · {visiblePreview.style}</p>
          <div className="whitespace-pre-wrap break-words rounded-[6px] border border-stone-border bg-pure-white p-3.5 text-sm text-ink-black">
            {visiblePreview.text}
          </div>
          {visiblePreview.unchanged && <p className="text-xs text-warm-gray">Your message already matches this style.</p>}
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
          <Badge variant={STATUS[d.status].variant} dot>{STATUS[d.status].label}</Badge>
        </div>
        <span className="text-xs text-mute tabular-nums">
          {fmt(d.createdAt)}
          {d.status === "pending_approval" && d.expiresAt ? ` · ${timeLeft(d.expiresAt)}` : ""}
        </span>
      </div>

      <MediaStrip base={`/api/partner/telegram/media/${d._id}`} kinds={d.media} />
      {d.status === "generating" && !d.preview ? (
        <p className="flex items-center gap-2 text-sm text-mute">
          <Loader2 className="size-4 animate-spin text-blue-edge" aria-hidden="true" /> Writing a version in your style…
        </p>
      ) : (
        (d.preview || !d.media.length) && <div className="whitespace-pre-wrap break-words rounded-xl border border-hairline bg-bg/60 p-4 text-sm text-ink">{d.preview}</div>
      )}

      {d.unchanged && d.preview && d.status === "pending_approval" && (
        <p className="text-xs text-mute">This preview is the same as the original message.</p>
      )}
      {d.error && d.status !== "generating" && (
        <p className="text-xs font-medium text-down">
          {d.status === "sending"
            ? "The last send attempt did not finish. Retrying is safe: it will not post twice."
            : "Could not create a new version, so the previous one is kept."}
        </p>
      )}
      {!d.groupActive && <p className="text-xs font-medium text-down">This channel is disconnected. Reconnect it to post this message.</p>}

      <details className="text-xs text-mute">
        <summary className="cursor-pointer select-none font-medium">Original message · style: {d.style}</summary>
        <p className="mt-2 whitespace-pre-wrap break-words">{d.original}</p>
      </details>

      {d.status === "pending_approval" && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Button
            size="sm"
            onClick={() => act("approve")}
            loading={busy === "approve"}
            disabled={!!busy || !d.groupActive}
            className="col-span-2 w-full sm:w-auto"
            icon={<Check className="size-3.5" strokeWidth={2} aria-hidden="true" />}
          >
            Approve &amp; post
          </Button>
          {!autoApprove && (
            <Button
              variant="soft"
              size="sm"
              onClick={() => act("approve", true)}
              loading={busy === "approve"}
              disabled={!!busy || !d.groupActive}
              className="col-span-2 w-full sm:w-auto"
            >
              Approve &amp; auto-approve future
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => act("regenerate")}
            loading={busy === "regenerate"}
            disabled={!!busy}
            className="w-full sm:w-auto"
            icon={<RefreshCw className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
          >
            Regenerate
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => act("reject")}
            loading={busy === "reject"}
            disabled={!!busy}
            className="w-full sm:w-auto"
            icon={<X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
          >
            Reject
          </Button>
        </div>
      )}
      {d.status === "sending" && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => act("approve")}
          loading={busy === "approve"}
          disabled={!!busy}
          icon={<Send className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
        >
          Retry send
        </Button>
      )}
    </Card>
  );
}

function HistoryCard({ items }: { items: DeliveryView[] }) {
  const [search, setSearch] = useState("");
  if (items.length === 0) return null;
  const q = search.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (d) =>
          d.group.toLowerCase().includes(q) ||
          (d.preview ?? d.original).toLowerCase().includes(q)
      )
    : items;

  const cols: Column<DeliveryView>[] = [
    {
      key: "group",
      header: "Channel",
      render: (d) => <span className="font-medium text-ink-black">{d.group}</span>,
    },
    {
      key: "preview",
      header: "Message",
      render: (d) => (
        <div className="max-w-md text-ink-black">
          <p className="line-clamp-2 whitespace-pre-wrap break-words">{d.preview || d.original || "(photo or video)"}</p>
          {d.autoApproved && <p className="mt-1 text-xs font-medium text-blue-edge">Auto-approved</p>}
          {d.status === "failed" && d.error && <p className="mt-1 text-xs font-medium text-down">{d.error}</p>}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (d) => (
        <Badge variant={STATUS[d.status].variant} dot>
          {STATUS[d.status].label}
        </Badge>
      ),
    },
    {
      key: "sentAt",
      header: "Date",
      render: (d) => (
        <span className="whitespace-nowrap text-xs text-warm-gray tabular-nums">
          {fmt(d.sentAt ?? d.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-ink-black">History</h2>
        <p className="text-[13px] text-warm-gray">Recent broadcasts processed for your channels</p>
      </div>
      <DataTable<DeliveryView>
        columns={cols}
        data={filtered}
        total={filtered.length}
        page={1}
        pageSize={Math.max(filtered.length, 25)}
        getRowId={(d) => d._id}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter history…"
        emptyMessage="No matching broadcasts."
      />
    </div>
  );
}
