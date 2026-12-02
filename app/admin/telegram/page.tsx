"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Send } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  DatePickerTrigger,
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
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";

type Status = "generating" | "pending_approval" | "sending" | "sent" | "rejected" | "failed" | "expired";
type Tab = "broadcasts" | "channels" | "log";

interface BroadcastRow {
  _id: string;
  text: string;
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
};
const ORDER: Status[] = ["generating", "pending_approval", "sending", "sent", "rejected", "failed", "expired"];
const MAX = 4000;
const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const ago = (iso: string | null) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

export default function TelegramAdminPage() {
  const [tab, setTab] = useState<Tab>("broadcasts");
  const [logFilter, setLogFilter] = useState<{ groupId?: string; partnerId?: string; broadcastId?: string }>({});
  const openLog = (f: typeof logFilter) => {
    setLogFilter(f);
    setTab("log");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telegram"
        description="Write one message. The AI rewrites it in each partner's style, swaps your name for theirs, and posts it to their connected channels."
      />
      <Tabs<Tab>
        value={tab}
        onChange={(k) => (k === "log" ? openLog({}) : setTab(k))}
        items={[
          { value: "broadcasts", label: "Send & broadcasts" },
          { value: "channels", label: "Connected channels" },
          { value: "log", label: "Message log" },
        ]}
      />
      {tab === "broadcasts" && <BroadcastsTab onOpenLog={openLog} />}
      {tab === "channels" && <ChannelsTab onOpenLog={openLog} />}
      {tab === "log" && <LogTab initial={logFilter} />}
    </div>
  );
}

/* ───────────────────────── Send & broadcasts ───────────────────────── */

function BroadcastsTab({ onOpenLog }: { onOpenLog: (f: { broadcastId: string }) => void }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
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
        body: JSON.stringify({ text, autoSend, scope }),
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
        <CardHeader title="Compose broadcast" description="Write as yourself. Names in Settings → names to replace swap automatically." />
        <Field label="Message" hint={`${text.length}/${MAX}`}>
          <Textarea rows={6} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write the message for all partners…" />
        </Field>
        <p className="-mt-1 text-xs text-mute">
          Placeholders: <code className="font-mono">{"{name}"}</code> <code className="font-mono">{"{link}"}</code>{" "}
          <code className="font-mono">{"{telegram}"}</code>.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-hairline bg-bg/50 p-4">
            <Checkbox
              checked={autoSend}
              onChange={setAutoSend}
              label={<span className="font-semibold text-ink">Send automatically</span>}
            />
            <p className="mt-1 pl-6 text-xs text-mute">
              Post right after the AI rewrite. Off: partners approve each message (unless they turned on auto-approve).
            </p>
          </div>
          <div className="rounded-xl border border-hairline bg-bg/50 p-4">
            <label className="mb-1.5 block text-xs font-semibold text-ink">Send to</label>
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
            disabled={!text.trim() || sending || reach.groups === 0}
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
                  <p className="line-clamp-2 whitespace-pre-wrap break-words text-sm text-ink">{r.text}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-mute">
                    <span>
                      {fmt(r.createdAt)} · {r.createdBy} · {r.deliveryCount} channels{r.scope === "primary" ? " (landing pages)" : ""}
                    </span>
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
  const [data, setData] = useState<{ broadcast: { text: string; createdAt: string; autoSend: boolean }; deliveries: DeliveryRow[] } | null>(null);
  const [retrying, setRetrying] = useState(false);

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
          <div className="whitespace-pre-wrap break-words rounded-xl border border-hairline bg-bg p-4 text-sm text-ink">
            {data.broadcast.text}
          </div>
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
      {d.error && <p className="text-xs font-medium text-down">{d.failedStage === "send" ? "Send" : "Rewrite"} error: {d.error}</p>}
      <p className="text-xs text-mute">{d.sentAt ? `Sent ${fmt(d.sentAt)}` : d.createdAt ? `Created ${fmt(d.createdAt)}` : ""}</p>
    </div>
  );
}

/* ───────────────────────── Connected channels ───────────────────────── */

function ChannelsTab({ onOpenLog }: { onOpenLog: (f: { groupId: string }) => void }) {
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

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-hairline px-5 py-4">
          <h2 className="mr-auto text-base font-semibold text-ink">Channels</h2>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Channel, @username or partner" className="w-60" />
          <NativeSelect value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="w-36">
            <option value="active">Connected</option>
            <option value="inactive">Disconnected</option>
            <option value="all">All</option>
          </NativeSelect>
          <NativeSelect value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className="w-40">
            <option value="all">Channels &amp; groups</option>
            <option value="channel">Channels</option>
            <option value="group">Old groups</option>
          </NativeSelect>
        </div>

        {loading && rows.length === 0 ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <div className="px-4 py-2">
            <ErrorState message={error} onRetry={() => void load()} bare />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState title="No channels" description="Partners connect their channels from the partner portal." bare />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead className="border-b border-hairline bg-bg-alt/70 text-[11px] font-semibold uppercase tracking-wider text-mute">
                <tr>
                  {["Channel", "Partner", "Status", "Messages", "Last sent", ""].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {rows.map((c) => (
                  <tr key={c._id} className="align-top transition-colors hover:bg-surface-hover">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{c.title}</p>
                      <p className="font-mono text-xs text-mute">{c.username ? `@${c.username}` : c.chatId}</p>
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
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{c.partner}</p>
                      <p className="text-xs text-mute">/{c.partnerSlug}{!c.partnerActive ? " · inactive" : ""}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={c.active ? "up" : "down"} dot>{c.active ? "Connected" : "Disconnected"}</Badge>
                      <p className="mt-1 text-xs text-mute">
                        {c.active ? `since ${fmt(c.connectedAt)}` : c.disconnectedAt ? `${fmt(c.disconnectedAt)} · ${c.disconnectReason ?? ""}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-mute tabular-nums">
                      <p className="text-sm font-semibold text-ink">{c.sentCount.toLocaleString()} sent</p>
                      <p>{c.sent24h} in 24h{c.pending ? ` · ${c.pending} in progress` : ""}{c.failed ? ` · ${c.failed} failed` : ""}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-xs text-mute">
                      <p className="text-sm text-ink">{ago(c.lastSentAt)}</p>
                      {c.lastSentText && <p className="line-clamp-2 whitespace-pre-wrap break-words">{c.lastSentText}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="ghost" size="sm" onClick={() => onOpenLog({ groupId: c._id })}>
                        Messages
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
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
  const [pages, setPages] = useState(1);
  const [open, setOpen] = useState<LogRow | null>(null);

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
      setPages(data.pages);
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

  const busy = rows.some((r) => r.status === "generating" || r.status === "sending");
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => void load(), 6000);
    return () => clearInterval(t);
  }, [busy, load]);

  const scoped = Object.values(scope).some(Boolean);
  const scopeLabel = scope.groupId ? "one channel" : scope.partnerId ? "one partner" : scope.broadcastId ? "one broadcast" : "";

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile label="Sent in last 24h" value={summary.sent24h.toLocaleString()} />
          <StatTile label="Failed in last 24h" value={summary.failed24h.toLocaleString()} />
          <StatTile label="Last message sent" value={ago(summary.lastSentAt)} subtext={summary.lastSentAt ? fmt(summary.lastSentAt) : undefined} />
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(q.trim());
          }}
          className="flex flex-wrap items-center gap-2.5 border-b border-hairline px-5 py-4"
        >
          <h2 className="mr-auto text-base font-semibold text-ink">
            Messages <span className="text-xs font-normal text-mute tabular-nums">({total.toLocaleString()})</span>
          </h2>
          <NativeSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status" className="w-40">
            <option value="all">All statuses</option>
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS[s].label}
              </option>
            ))}
          </NativeSelect>
          <DatePickerTrigger label="From" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <DatePickerTrigger label="To" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          <SearchInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onClear={() => {
              setQ("");
              setQuery("");
              setPage(1);
            }}
            placeholder="Search text"
            className="w-48"
          />
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>

        {scoped && (
          <div className="flex items-center justify-between gap-2 border-b border-hairline bg-primary-50 px-5 py-2 text-xs">
            <span className="font-medium text-primary-800">Showing messages for {scopeLabel}.</span>
            <button type="button" onClick={() => { setScope({}); setPage(1); }} className="font-semibold text-primary-700 hover:underline">
              Show all
            </button>
          </div>
        )}

        {loading && rows.length === 0 ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <div className="px-4 py-2">
            <ErrorState message={error} onRetry={() => void load()} bare />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState title="No messages" description="Messages posted (or attempted) in partners' channels show up here." bare />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="border-b border-hairline bg-bg-alt/70 text-[11px] font-semibold uppercase tracking-wider text-mute">
                <tr>
                  {["Date", "Partner / channel", "Message", "Status"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {rows.map((d) => (
                  <tr key={d._id} className="cursor-pointer align-top transition-colors hover:bg-surface-hover" onClick={() => setOpen(d)}>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-mute tabular-nums">
                      {fmt(d.sentAt ?? d.createdAt)}
                      <p className="text-[11px] text-faint">{d.sentAt ? "sent" : "created"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{d.partner}</p>
                      <p className="text-xs text-mute">{d.group}{d.username ? ` · @${d.username}` : ""}</p>
                    </td>
                    <td className="max-w-md px-4 py-3.5 text-ink-body">
                      <p className="line-clamp-2 whitespace-pre-wrap break-words">{d.preview ?? d.sourceText ?? d.original}</p>
                      {d.error && <p className="mt-1 text-xs font-medium text-down">{d.error}</p>}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge>
                        {d.autoApproved && <Badge variant="accent">Auto</Badge>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="border-t border-hairline px-5 py-3">
            <Pagination page={page} totalPages={pages} onPageChange={setPage} />
          </div>
        )}
      </Card>

      {open && (
        <Drawer isOpen onClose={() => setOpen(null)} title="Message">
          <div className="space-y-4">
            <DeliveryCard d={open} />
            <div className="space-y-1.5 rounded-xl border border-hairline bg-bg/60 p-4 text-xs text-mute">
              <p className="font-semibold text-ink">Original broadcast</p>
              <p className="whitespace-pre-wrap break-words">{open.original}</p>
              <p>by {open.createdBy}{open.telegramMessageId ? ` · Telegram message #${open.telegramMessageId}` : ""}</p>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
