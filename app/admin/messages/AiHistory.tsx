"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Send, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorState, Pagination, SearchInput, Skeleton, StatTile, type BadgeVariant } from "@/components/admin/AdminPrimitives";
import { Drawer } from "@/components/admin/Drawer";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { MediaStrip } from "@/components/hub/attachments";
import { useApi } from "@/lib/use-api";
import { ago, fmt } from "./format";

type Status = "generating" | "pending_approval" | "sending" | "sent" | "rejected" | "failed" | "expired" | "deleted";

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
  promo?: boolean;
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
const mediaUrl = (broadcastId: string) => `/api/admin/telegram/broadcasts/${broadcastId}/media`;
const filesLabel = (media: string[]) => {
  const videos = media.filter((k) => k === "video").length;
  const photos = media.length - videos;
  return [photos && `${photos} ${photos === 1 ? "photo" : "photos"}`, videos && `${videos} ${videos === 1 ? "video" : "videos"}`].filter(Boolean).join(", ");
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

export function AiBroadcasts({ onOpenLog }: { onOpenLog: (f: { broadcastId: string }) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set("q", query);
  const { data: list, loading, error, reload: load } = useApi<{ broadcasts: BroadcastRow[]; pages: number }>(
    `/api/admin/telegram/broadcasts?${params}`,
    { refetchInterval: (d) => (d?.broadcasts.some((r) => (r.counts.generating ?? 0) > 0 || (r.counts.sending ?? 0) > 0 || (r.counts.pending_approval ?? 0) > 0) ? 5000 : false) }
  );
  const rows = list?.broadcasts ?? [];
  const pages = list?.pages ?? 1;

  return (
    <>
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
                    {r.promo && <Badge variant="accent">Broker promo</Badge>}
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

      {open && <BroadcastDrawer id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </>
  );
}

function BroadcastDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => Promise<void> }) {
  const { showToast } = useToast();
  const [retrying, setRetrying] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, reload: load } = useApi<{ broadcast: { text: string; media: string[]; createdAt: string; autoSend: boolean }; deliveries: DeliveryRow[] }>(`/api/admin/telegram/broadcasts/${id}`, {
    refetchInterval: (d) => (d?.deliveries.some((x) => x.status === "generating" || x.status === "pending_approval" || x.status === "sending") ? 5000 : false),
  });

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

/** One row per channel a broadcast was (or will be) posted to. */
export function DeliveryLog({ initial }: { initial: { groupId?: string; partnerId?: string; broadcastId?: string } }) {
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

  const params = new URLSearchParams({ status, page: String(page) });
  if (query) params.set("q", query);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  for (const [k, v] of Object.entries(scope)) if (v) params.set(k, v);
  const { data, loading, error, reload: load } = useApi<{ deliveries: LogRow[]; summary: { sent24h: number; failed24h: number; lastSentAt: string | null }; total: number }>(
    `/api/admin/telegram/deliveries?${params}`,
    { refetchInterval: (d) => (d?.deliveries.some((r) => r.status === "generating" || r.status === "sending") ? 6000 : false) }
  );
  const rows = data?.deliveries ?? [];
  const summary = data?.summary ?? null;
  const total = data?.total ?? 0;

  const removeSelected = async () => {
    setDeleting(true);
    const r = await deleteFromChannels({ ids: selected });
    showToast(r.text, r.tone);
    setDeleting(false);
    setAsking(false);
    setSelected([]);
    await load();
  };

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
          <StatTile label="Sent in last 24h" value={summary.sent24h.toLocaleString()} active={status === "sent"} onClick={() => { setStatus(status === "sent" ? "all" : "sent"); setPage(1); }} />
          <StatTile label="Failed in last 24h" value={summary.failed24h.toLocaleString()} active={status === "failed"} onClick={() => { setStatus(status === "failed" ? "all" : "failed"); setPage(1); }} />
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
