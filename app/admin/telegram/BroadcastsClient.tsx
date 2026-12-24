"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Send, Trash2, Unlink } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  EmptyState,
  ErrorState,
  Field,
  NativeSelect,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  StatTile,
  Tabs,
  Textarea,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { AttachmentPicker, MediaStrip, useAttachments } from "@/components/hub/attachments";
import { MAX_CAPTION } from "@/lib/telegram/media-rules";
import { BotPanel } from "@/bot/ui/BotPanel";

type Status = "generating" | "pending_approval" | "sending" | "sent" | "rejected" | "failed" | "expired" | "deleted";
type Tab = "broadcasts" | "channels" | "log" | "bot";

interface BroadcastRow {
  _id: string;
  text: string;
  /** Kind of each attached file, in order. */
  media: string[];
  createdBy: string;
  createdAt: string;
  deliveryCount: number;
  autoSend: boolean;
  scope: "all" | "primary";
  counts: Partial<Record<Status, number>>;
  autoApprovedCount: number;
  lastSentAt: string | null;
}

interface DeliveryRow {
  _id: string;
  partner: string;
  group: string;
  username: string | null;
  chatType: string;
  isPrimary: boolean;
  style: string;
  status: Status;
  autoApproved: boolean;
  sourceText: string | null;
  preview: string | null;
  error: string | null;
  failedStage: "generate" | "send" | null;
  sentAt: string | null;
}

interface LogRow extends DeliveryRow {
  broadcastId: string;
  original: string;
  media: string[];
  createdBy: string;
  partnerId: string;
  groupId: string;
  createdAt: string;
  telegramMessageId: number | null;
}

interface ChannelRow {
  _id: string;
  chatId: string;
  title: string;
  username: string | null;
  chatType: string;
  connectedVia: "bot" | "site";
  isPrimary: boolean;
  linkMatched: boolean | null;
  active: boolean;
  partnerId: string;
  partner: string;
  partnerSlug: string;
  partnerActive: boolean;
  landingLink: string;
  connectedAt: string;
  disconnectedAt: string | null;
  disconnectReason: string | null;
  sentCount: number;
  lastSentAt: string | null;
  lastSentText: string | null;
  failed: number;
  pending: number;
  sent24h: number;
}

const STATUS: Record<Status, { label: string; variant: BadgeVariant }> = {
  generating: { label: "Rewriting", variant: "mute" },
  pending_approval: { label: "Awaiting partner", variant: "warn" },
  sending: { label: "Sending", variant: "accent" },
  sent: { label: "Sent", variant: "up" },
  rejected: { label: "Rejected", variant: "mute" },
  failed: { label: "Failed", variant: "down" },
  expired: { label: "Expired", variant: "mute" },
  deleted: { label: "Deleted", variant: "mute" },
};
const ORDER: Status[] = ["generating", "pending_approval", "sending", "sent", "rejected", "failed", "expired", "deleted"];
const MAX = 4000;
const mediaUrl = (broadcastId: string) => `/api/admin/telegram/broadcasts/${broadcastId}/media`;
const filesLabel = (media: string[]) => {
  const videos = media.filter((k) => k === "video").length;
  const photos = media.length - videos;
  return [photos && `${photos} ${photos === 1 ? "photo" : "photos"}`, videos && `${videos} ${videos === 1 ? "video" : "videos"}`].filter(Boolean).join(", ");
};
const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const ago = (iso: string | null) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

/** Deletes messages from the channels and says what happened. */
async function deleteFromChannels(body: { ids: string[] } | { broadcastId: string }): Promise<{ text: string; tone: "success" | "error" | "info" }> {
  const res = await fetch("/api/admin/telegram/deliveries/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; deleted: number; stopped: number; skipped: number; failed: { error: string }[] } | null;
  if (!res?.ok || !data?.ok) return { text: data?.error || "Could not delete. Please try again.", tone: "error" };
  const reasons = [...new Set(data.failed.map((f) => f.error))];
  const parts = [
    data.deleted && `${data.deleted} deleted from Telegram.`,
    data.stopped && `${data.stopped} stopped before posting.`,
    data.skipped && `${data.skipped} had nothing to delete.`,
    data.failed.length && `${data.failed.length} not deleted: ${reasons.slice(0, 2).join(" ")}`,
  ].filter(Boolean);
  return { text: parts.join(" ") || "Nothing to delete.", tone: data.failed.length ? "error" : data.deleted || data.stopped ? "success" : "info" };
}

export function BroadcastsClient({ trader }: { trader: boolean }) {
  const [tab, setTab] = useState<Tab>("broadcasts");
  const [logFilter, setLogFilter] = useState<{ groupId?: string; partnerId?: string; broadcastId?: string }>({});
  const openLog = (f: typeof logFilter) => {
    setLogFilter(f);
    setTab("log");
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Telegram"
        highlight="Broadcasts"
        description="Write one message. The AI rewrites it in each partner's style, swaps your name for theirs, and posts it to their connected channels."
      />
      <Tabs<Tab>
        value={tab}
        onChange={(k) => (k === "log" ? openLog({}) : setTab(k))}
        items={[
          { value: "broadcasts", label: "Send & broadcasts" },
          { value: "channels", label: "Connected channels" },
          { value: "log", label: "Message log" },
          ...(trader ? [] : [{ value: "bot" as const, label: "Bot" }]),
        ]}
      />
      {tab === "broadcasts" && <BroadcastsTab trader={trader} onOpenLog={openLog} />}
      {tab === "channels" && <ChannelsTab trader={trader} onOpenLog={openLog} />}
      {tab === "log" && <LogTab initial={logFilter} />}
      {tab === "bot" && !trader && <BotPanel />}
    </div>
  );
}

/* ───────────────────────── Send & broadcasts ───────────────────────── */

function BroadcastsTab({ trader, onOpenLog }: { trader: boolean; onOpenLog: (f: { broadcastId: string }) => void }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const att = useAttachments();
  const limit = att.files.length ? MAX_CAPTION : MAX;
  const [autoSend, setAutoSend] = useState(true);
  const [scope, setScope] = useState<"all" | "primary">("all");
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [rows, setRows] = useState<BroadcastRow[]>([]);
  const [targets, setTargets] = useState({ groups: 0, partners: 0, primaryGroups: 0, primaryPartners: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const load = useCallback(async () => {
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (query) params.set("q", query);
      const res = await fetch(`/api/admin/telegram/broadcasts?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to load broadcasts");
      setRows(data.broadcasts);
      setTargets(data.targets);
      setPages(data.pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load broadcasts");
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const active = rows.some((r) => (r.counts.generating ?? 0) > 0 || (r.counts.sending ?? 0) > 0 || (r.counts.pending_approval ?? 0) > 0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, [active, load]);

  const reach = scope === "primary" ? { groups: targets.primaryGroups, partners: targets.primaryPartners } : targets;

  const create = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/admin/telegram/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, media: att.ids, autoSend, scope }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast(
          data.deliveries > 0
            ? autoSend
              ? `Rewriting for ${data.deliveries} channels. Each one is posted as soon as it is ready.`
              : `Rewriting for ${data.deliveries} channels. Partners review each one before it is posted.`
            : "Saved, but no partner has a connected channel yet.",
          data.deliveries > 0 ? "success" : "info"
        );
        setText("");
        att.clear();
        setPage(1);
        await load();
      } else showToast(data.error ?? "Could not create the broadcast.", "error");
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setSending(false);
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <CardHeader title="Compose broadcast" description={trader ? "Write as yourself. The AI rewrites the text for each partner. Photos and videos are sent as they are." : "Write as yourself. Names in Settings → names to replace swap automatically. Photos and videos are sent as they are."} />
        <div {...att.zone}>
          <Field label="Message" hint={`${text.length}/${limit}`} error={text.length > limit ? `Up to ${limit} characters${att.files.length ? " with photos or videos attached" : ""}` : undefined}>
            <Textarea rows={6} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write the message for all partners…" />
          </Field>
          <AttachmentPicker att={att} />
        </div>
        <p className="-mt-1 text-xs text-mute">
          Placeholders: <code className="font-mono">{"{name}"}</code> <code className="font-mono">{"{link}"}</code>{" "}
          <code className="font-mono">{"{telegram}"}</code>.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[10px] border border-stone-border bg-stone-canvas p-4">
            <Checkbox
              checked={autoSend}
              onChange={setAutoSend}
              label={<span className="font-medium text-ink-black">Send automatically</span>}
            />
            <p className="mt-1 pl-6 text-xs text-warm-gray">
              Post right after the AI rewrite. Off: partners approve each message (unless they turned on auto-approve).
            </p>
          </div>
          <div className="rounded-[10px] border border-stone-border bg-stone-canvas p-4">
            <label className="mb-1.5 block text-xs font-medium text-ink-black">Send to</label>
            <NativeSelect aria-label="Broadcast target channels" value={scope} onChange={(e) => setScope(e.target.value as "all" | "primary")}>
              <option value="all">All connected channels</option>
              <option value="primary">Only landing page channels</option>
            </NativeSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
          <p className="text-sm text-mute">
            Goes to <span className="font-semibold text-ink tabular-nums">{reach.groups}</span>{" "}
            {reach.groups === 1 ? "channel" : "channels"} of{" "}
            <span className="font-semibold text-ink tabular-nums">{reach.partners}</span>{" "}
            {reach.partners === 1 ? "partner" : "partners"}.
          </p>
          <Button
            onClick={() => setConfirming(true)}
            disabled={(!text.trim() && !att.files.length) || text.length > limit || !!att.problem || sending || reach.groups === 0}
            loading={sending}
            icon={<Send className="size-4" strokeWidth={1.5} aria-hidden="true" />}
          >
            {autoSend ? "Send to channels" : "Create previews"}
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Broadcasts</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(q.trim());
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <SearchInput
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onClear={() => {
                setQ("");
                setQuery("");
                setPage(1);
              }}
              placeholder="Search messages"
              className="w-52"
            />
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void load()}
              icon={<RefreshCw className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
            >
              Refresh
            </Button>
          </form>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : error ? (
          <div className="px-4 py-2">
            <ErrorState message={error} onRetry={() => void load()} bare />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState
              title={query ? "No matching broadcasts" : "No broadcasts yet"}
              description="Each message shows up here with its delivery status per channel."
              icon={<Send className="size-5" strokeWidth={1.5} aria-hidden="true" />}
              bare
            />
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {rows.map((r) => (
              <li key={r._id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 transition hover:bg-surface-hover">
                <button type="button" onClick={() => setOpen(r._id)} className="min-w-0 flex-1 text-left">
                  <p className="line-clamp-2 whitespace-pre-wrap break-words text-sm text-ink">{r.text || `(${filesLabel(r.media)})`}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-mute">
                    <span>
                      {fmt(r.createdAt)} · {r.createdBy} · {r.deliveryCount} channels{r.scope === "primary" ? " (landing pages)" : ""}
                    </span>
                    {r.media.length > 0 && r.text && <Badge variant="mute">{filesLabel(r.media)}</Badge>}
                    <Badge variant={r.autoSend ? "accent" : "mute"}>{r.autoSend ? "Auto-send" : "Partner approval"}</Badge>
                    {ORDER.filter((s) => r.counts[s]).map((s) => (
                      <Badge key={s} variant={STATUS[s].variant}>
                        {STATUS[s].label} {r.counts[s]}
                      </Badge>
                    ))}
                    {r.lastSentAt && <span>last sent {ago(r.lastSentAt)}</span>}
                  </div>
                </button>
                <Button variant="ghost" size="sm" onClick={() => onOpenLog({ broadcastId: r._id })}>
                  Log
                </Button>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="border-t border-hairline px-5 py-3">
            <Pagination page={page} totalPages={pages} onPageChange={setPage} />
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={confirming}
        title={autoSend ? "Send to all channels?" : "Create previews for all partners?"}
        message={
          autoSend
            ? `The message is rewritten for ${reach.groups} channels, a few seconds apart, and each version is posted as soon as it is ready. This cannot be undone.`
            : `A rewrite is generated for ${reach.groups} channels. Partners who have not turned on auto-approve must approve each one before it is posted.`
        }
        confirmLabel={autoSend ? "Send now" : "Create previews"}
        variant="primary"
        loading={sending}
        onConfirm={create}
        onCancel={() => setConfirming(false)}
      />

      {open && <BroadcastDrawer id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

function BroadcastDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => Promise<void> }) {
  const { showToast } = useToast();
  const [data, setData] = useState<{ broadcast: { text: string; media: string[]; createdAt: string; autoSend: boolean }; deliveries: DeliveryRow[] } | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/telegram/broadcasts/${id}`, { cache: "no-store" });
    const json = await res.json();
    if (res.ok && json.ok) setData(json);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const active = data?.deliveries.some((d) => d.status === "generating" || d.status === "pending_approval" || d.status === "sending");
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, [active, load]);

  const failedRewrites = data?.deliveries.filter((d) => d.status === "failed" && d.failedStage === "generate").length ?? 0;

  const removable = data?.deliveries.filter((d) => ["sent", "generating", "pending_approval"].includes(d.status)).length ?? 0;
  const removeAll = async () => {
    setDeleting(true);
    const r = await deleteFromChannels({ broadcastId: id });
    showToast(r.text, r.tone);
    setDeleting(false);
    setAsking(false);
    await Promise.all([load(), onChanged()]);
  };

  const retry = async () => {
    setRetrying(true);
    try {
      const res = await fetch(`/api/admin/telegram/broadcasts/${id}/retry`, { method: "POST" });
      const json = await res.json();
      showToast(res.ok && json.ok ? `Retrying ${json.requeued} messages.` : json.error ?? "Could not retry.", res.ok && json.ok ? "success" : "error");
      await Promise.all([load(), onChanged()]);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Drawer isOpen onClose={onClose} title="Broadcast deliveries">
      {!data ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="space-y-4">
          <MediaStrip base={mediaUrl(id)} kinds={data.broadcast.media} />
          {data.broadcast.text && (
            <div className="whitespace-pre-wrap break-words rounded-xl border border-hairline bg-bg p-4 text-sm text-ink">{data.broadcast.text}</div>
          )}
          {removable > 0 && (
            <Button variant="secondary" size="sm" className="text-down" onClick={() => setAsking(true)} icon={<Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
              Delete from all channels
            </Button>
          )}
          <ConfirmDialog
            isOpen={asking}
            title="Delete this message from all channels?"
            message={`It is removed from ${removable} ${removable === 1 ? "channel" : "channels"} for everyone, and not posted where it is still waiting. This cannot be undone.`}
            confirmLabel="Delete everywhere"
            variant="danger"
            loading={deleting}
            onConfirm={() => void removeAll()}
            onCancel={() => setAsking(false)}
          />
          {failedRewrites > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={retry}
              loading={retrying}
              icon={<RefreshCw className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
            >
              Retry {failedRewrites} failed {failedRewrites === 1 ? "rewrite" : "rewrites"}
            </Button>
          )}
          {data.deliveries.length === 0 && <p className="text-sm text-mute">No partner had a connected channel when this was created.</p>}
          {data.deliveries.map((d) => (
            <DeliveryCard key={d._id} d={d} />
          ))}
        </div>
      )}
    </Drawer>
  );
}

function DeliveryCard({ d }: { d: DeliveryRow & { createdAt?: string; original?: string } }) {
  return (
    <div className="space-y-2 rounded-xl border border-hairline bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{d.partner}</p>
          <p className="truncate text-xs text-mute">
            {d.group}
            {d.username ? ` · @${d.username}` : ""}
            {d.isPrimary ? " · landing page" : ""}
            {d.chatType !== "channel" ? " · group (old)" : ""} · {d.style}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {d.autoApproved && <Badge variant="accent">Auto</Badge>}
          <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge>
        </div>
      </div>
      {d.preview && <p className="line-clamp-6 whitespace-pre-wrap break-words text-sm text-ink-body">{d.preview}</p>}
      {d.sourceText && (
        <details className="text-xs text-mute">
          <summary className="cursor-pointer select-none font-medium">Personalised text sent to the AI</summary>
          <p className="mt-1 whitespace-pre-wrap break-words">{d.sourceText}</p>
        </details>
      )}
      {d.error && <p className="text-xs font-medium text-down">{d.status === "failed" ? `${d.failedStage === "send" ? "Send" : "Rewrite"} error: ` : ""}{d.error}</p>}
      <p className="text-xs text-mute">{d.sentAt ? `Sent ${fmt(d.sentAt)}` : d.createdAt ? `Created ${fmt(d.createdAt)}` : ""}</p>
    </div>
  );
}

/* ───────────────────────── Connected channels ───────────────────────── */

function ChannelsTab({ trader, onOpenLog }: { trader: boolean; onOpenLog: (f: { groupId: string }) => void }) {
  const { showToast } = useToast();
  const [toDisconnect, setToDisconnect] = useState<ChannelRow | null>(null);
  const [forceTarget, setForceTarget] = useState<ChannelRow | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [rows, setRows] = useState<ChannelRow[]>([]);
  const [summary, setSummary] = useState<{ active: number; channels: number; legacyGroups: number; partnersWithPrimary: number; mismatched: number; lastSentAt: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("active");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status, type });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/telegram/channels?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to load channels");
      setRows(data.channels);
      setSummary(data.summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load channels");
    } finally {
      setLoading(false);
    }
  }, [status, type, q]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const channelColumns: Column<ChannelRow>[] = [
    {
      key: "title",
      header: "Channel",
      render: (c) => (
        <div>
          <p className="font-medium text-ink-black">{c.title}</p>
          <p className="font-mono text-xs text-warm-gray">{c.username ? `@${c.username}` : c.chatId}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {c.isPrimary && <Badge variant="accent">Landing page</Badge>}
            {c.chatType !== "channel" && <Badge variant="mute">Group (old)</Badge>}
            {c.connectedVia === "site" && <Badge variant="silver">Detected by site</Badge>}
            {c.isPrimary && c.linkMatched === false && (
              <Badge variant="down">
                <AlertTriangle className="size-3" strokeWidth={2} aria-hidden="true" /> Not the landing link
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "partner",
      header: "Partner",
      render: (c) => (
        <div>
          <p className="font-medium text-ink-black">{c.partner}</p>
          <p className="text-xs text-warm-gray">
            /{c.partnerSlug}
            {!c.partnerActive ? " · inactive" : ""}
          </p>
        </div>
      ),
    },
    {
      key: "active",
      header: "Status",
      render: (c) => (
        <div>
          <Badge variant={c.active ? "up" : "down"} dot>
            {c.active ? "Connected" : "Disconnected"}
          </Badge>
          <p className="mt-1 text-xs text-warm-gray">
            {c.active ? `since ${fmt(c.connectedAt)}` : c.disconnectedAt ? `${fmt(c.disconnectedAt)} · ${({ disconnected_by_admin: "by admin", disconnected_by_partner: "by partner" } as Record<string, string>)[c.disconnectReason ?? ""] ?? c.disconnectReason ?? ""}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "sentCount",
      header: "Messages",
      numeric: true,
      render: (c) => (
        <div className="text-xs text-warm-gray tabular-nums">
          <p className="text-sm font-medium text-ink-black">{c.sentCount.toLocaleString()} sent</p>
          <p>
            {c.sent24h} in 24h{c.pending ? ` · ${c.pending} in progress` : ""}
            {c.failed ? ` · ${c.failed} failed` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "lastSentAt",
      header: "Last sent",
      render: (c) => (
        <div className="max-w-xs text-xs text-warm-gray">
          <p className="text-sm text-ink-black">{ago(c.lastSentAt)}</p>
          {c.lastSentText && <p className="line-clamp-2 whitespace-pre-wrap break-words">{c.lastSentText}</p>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      sortable: false,
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => onOpenLog({ groupId: c._id })}>
            Messages
          </Button>
          {c.active && !trader && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setToDisconnect(c)}
              className="text-down hover:bg-down-bg"
              icon={<Unlink className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
            >
              Disconnect
            </Button>
          )}
        </div>
      ),
    },
  ];

  const runDisconnect = async (c: ChannelRow, force: boolean) => {
    setDisconnecting(true);
    try {
      const res = await fetch(`/api/admin/telegram/channels/${c._id}/disconnect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string; botLeft?: boolean };
      if (res.ok && data.ok) {
        showToast(
          data.botLeft === false
            ? `"${c.title}" disconnected. The bot may still be in the channel: remove it there by hand.`
            : `"${c.title}" disconnected. The bot left the channel.`,
          "success"
        );
        setToDisconnect(null);
        setForceTarget(null);
        await load();
      } else if (data.error === "leave_failed" && !force) {
        // Telegram didn't answer: offer a second, explicit "disconnect anyway".
        setToDisconnect(null);
        setForceTarget(c);
      } else {
        showToast(data.message || data.error || "Could not disconnect the channel.", "error");
        setToDisconnect(null);
        setForceTarget(null);
        if (res.status === 404) await load();
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Connected" value={summary.active.toLocaleString()} subtext={`${summary.channels} channels · ${summary.legacyGroups} old groups`} />
          <StatTile label="Partners with landing channel" value={summary.partnersWithPrimary.toLocaleString()} />
          <StatTile label="Wrong landing channel" value={summary.mismatched.toLocaleString()} subtext="Channel ≠ landing page link" />
          <StatTile label="Last message sent" value={ago(summary.lastSentAt)} subtext={summary.lastSentAt ? fmt(summary.lastSentAt) : undefined} />
        </div>
      )}

      <DataTable<ChannelRow>
        columns={channelColumns}
        data={rows}
        total={rows.length}
        page={1}
        pageSize={Math.max(rows.length, 25)}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        getRowId={(c) => c._id}
        search={q}
        onSearchChange={setQ}
        searchPlaceholder="Channel, @username or partner"
        toolbar={
          <UnifiedFilterBar
            filters={[
              {
                kind: "select",
                key: "status",
                label: "Status",
                emptyValue: "all",
                emptyLabel: "All",
                value: status,
                onChange: setStatus,
                options: [
                  { value: "active", label: "Connected" },
                  { value: "inactive", label: "Disconnected" },
                ],
              },
              {
                kind: "select",
                key: "type",
                label: "Type",
                emptyValue: "all",
                emptyLabel: "Channels & groups",
                value: type,
                onChange: setType,
                options: [
                  { value: "channel", label: "Channels" },
                  { value: "group", label: "Old groups" },
                ],
              },
            ] satisfies UnifiedFilterDef[]}
            onClearAll={() => {
              setStatus("all");
              setType("all");
            }}
          />
        }
        emptyMessage="Partners connect their channels from the partner portal."
      />
      <ConfirmDialog
        isOpen={toDisconnect !== null}
        title={`Disconnect "${toDisconnect?.title ?? ""}"?`}
        message={`${toDisconnect?.isPrimary ? "This is the landing page channel of " : "Partner: "}${toDisconnect?.partner ?? ""}. The bot leaves the channel and it stops receiving all broadcasts. The partner has to connect it again to resume. Type DISCONNECT to confirm.`}
        typeToConfirm="DISCONNECT"
        confirmLabel="Disconnect channel"
        variant="danger"
        loading={disconnecting}
        onConfirm={() => toDisconnect && void runDisconnect(toDisconnect, false)}
        onCancel={() => setToDisconnect(null)}
      />
      <ConfirmDialog
        isOpen={forceTarget !== null}
        title="Telegram didn't respond"
        message={`We couldn't confirm the bot left "${forceTarget?.title ?? ""}". Disconnect it here anyway? Broadcasts stop right away, but the bot may stay in the channel until you remove it there by hand.`}
        confirmLabel="Disconnect anyway"
        variant="danger"
        loading={disconnecting}
        onConfirm={() => forceTarget && void runDisconnect(forceTarget, true)}
        onCancel={() => setForceTarget(null)}
      />
    </div>
  );
}

/* ───────────────────────── Message log ───────────────────────── */

function LogTab({ initial }: { initial: { groupId?: string; partnerId?: string; broadcastId?: string } }) {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [summary, setSummary] = useState<{ sent24h: number; failed24h: number; lastSentAt: string | null } | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [scope, setScope] = useState(initial);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<LogRow | null>(null);
  const { showToast } = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // A new search or filter starts a new selection, so nothing out of sight gets deleted. Changing pages keeps it.
  useEffect(() => {
    setSelected([]);
  }, [status, query, from, to, scope]);

  useEffect(() => {
    setScope(initial);
    setPage(1);
  }, [initial]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status, page: String(page) });
      if (query) params.set("q", query);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      for (const [k, v] of Object.entries(scope)) if (v) params.set(k, v);
      const res = await fetch(`/api/admin/telegram/deliveries?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to load message log");
      setRows(data.deliveries);
      setSummary(data.summary);
      setTotal(data.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load message log");
    } finally {
      setLoading(false);
    }
  }, [status, page, query, from, to, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const removeSelected = async () => {
    setDeleting(true);
    const r = await deleteFromChannels({ ids: selected });
    showToast(r.text, r.tone);
    setDeleting(false);
    setAsking(false);
    setSelected([]);
    await load();
  };

  const busy = rows.some((r) => r.status === "generating" || r.status === "sending");
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => void load(), 6000);
    return () => clearInterval(t);
  }, [busy, load]);

  const scoped = Object.values(scope).some(Boolean);
  const scopeLabel = scope.groupId ? "one channel" : scope.partnerId ? "one partner" : scope.broadcastId ? "one broadcast" : "";

  const logColumns: Column<LogRow>[] = [
    {
      key: "createdAt",
      header: "Date",
      render: (d) => (
        <div className="whitespace-nowrap text-xs text-warm-gray tabular-nums">
          {fmt(d.sentAt ?? d.createdAt)}
          <p className="text-[11px] text-ash-gray">{d.sentAt ? "sent" : "created"}</p>
        </div>
      ),
    },
    {
      key: "partner",
      header: "Partner / channel",
      render: (d) => (
        <div>
          <p className="font-medium text-ink-black">{d.partner}</p>
          <p className="text-xs text-warm-gray">
            {d.group}
            {d.username ? ` · @${d.username}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "preview",
      header: "Message",
      render: (d) => (
        <div className="max-w-md text-ink-black">
          <p className="line-clamp-2 whitespace-pre-wrap break-words">{d.preview || d.sourceText || d.original || `(${filesLabel(d.media)})`}</p>
          {d.media.length > 0 && (d.preview || d.original) && <p className="mt-1 text-xs text-warm-gray">{filesLabel(d.media)}</p>}
          {d.error && <p className="mt-1 text-xs font-medium text-down">{d.error}</p>}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (d) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge>
          {d.autoApproved && <Badge variant="accent">Auto</Badge>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile label="Sent in last 24h" value={summary.sent24h.toLocaleString()} />
          <StatTile label="Failed in last 24h" value={summary.failed24h.toLocaleString()} />
          <StatTile label="Last message sent" value={ago(summary.lastSentAt)} subtext={summary.lastSentAt ? fmt(summary.lastSentAt) : undefined} />
        </div>
      )}

      {scoped && (
        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-blue-edge/35 bg-blue-wash/45 px-5 py-2.5 text-xs">
          <span className="font-medium text-ink-black">Showing messages for {scopeLabel}.</span>
          <button type="button" onClick={() => { setScope({}); setPage(1); }} className="font-medium text-blue-edge hover:underline">
            Show all
          </button>
        </div>
      )}

      <DataTable<LogRow>
        columns={logColumns}
        data={rows}
        total={total}
        page={page}
        pageSize={25}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        getRowId={(d) => d._id}
        onRowClick={(d) => setOpen(d)}
        selectedIds={selected}
        onSelectionChange={(ids) => setSelected(ids.slice(0, 500))}
        toolbarExtra={
          selected.length > 0 && (
            <Button size="sm" variant="secondary" className="text-down" onClick={() => setAsking(true)} icon={<Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
              Delete from channels
            </Button>
          )
        }
        onPageChange={setPage}
        search={q}
        onSearchChange={(val) => {
          setQ(val);
          setQuery(val.trim());
          setPage(1);
        }}
        searchPlaceholder="Search message text…"
        toolbar={
          <UnifiedFilterBar
            filters={[
              {
                kind: "select",
                key: "status",
                label: "Status",
                emptyValue: "all",
                emptyLabel: "All statuses",
                value: status,
                onChange: (v) => {
                  setStatus(v);
                  setPage(1);
                },
                options: ORDER.map((s) => ({ value: s, label: STATUS[s].label })),
              },
              {
                kind: "daterange",
                key: "sent",
                label: "Sent date",
                from,
                to,
                onChange: (f, t) => {
                  setFrom(f);
                  setTo(t);
                  setPage(1);
                },
              },
            ] satisfies UnifiedFilterDef[]}
            onClearAll={() => {
              setStatus("all");
              setFrom("");
              setTo("");
              setPage(1);
            }}
          />
        }
        emptyMessage="Messages posted (or attempted) in partners' channels show up here."
      />

      <ConfirmDialog
        isOpen={asking}
        title={`Delete ${selected.length} ${selected.length === 1 ? "message" : "messages"} from Telegram?`}
        message="They are removed from the channels for everyone. Messages still waiting are not posted. Telegram may refuse messages older than 48 hours. This cannot be undone."
        confirmLabel="Delete from channels"
        variant="danger"
        loading={deleting}
        onConfirm={() => void removeSelected()}
        onCancel={() => setAsking(false)}
      />

      {open && (
        <Drawer isOpen onClose={() => setOpen(null)} title="Message">
          <div className="space-y-4">
            <MediaStrip base={mediaUrl(open.broadcastId)} kinds={open.media} />
            <DeliveryCard d={open} />
            <div className="space-y-1.5 rounded-[10px] border border-stone-border bg-stone-canvas p-4 text-xs text-warm-gray">
              <p className="font-medium text-ink-black">Original broadcast</p>
              <p className="whitespace-pre-wrap break-words">{open.original || `(${filesLabel(open.media)})`}</p>
              <p>by {open.createdBy}{open.telegramMessageId ? ` · Telegram message #${open.telegramMessageId}` : ""}</p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
