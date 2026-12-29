"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Card, Drawer, ErrorState, PageHeader, SegmentedControl, Skeleton, Tabs, type BadgeVariant } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { Column } from "@/components/admin/DataTable";
import { useToast } from "@/components/admin/Toast";
import { api, FilterBar, Loading, ServerTable, Shell, useFilters, useOptions } from "@/components/hub/kit";
import { addDays, APP_TZ_LABEL, dayOf, fmtDateTime, fmtDay, fmtTime } from "@/lib/app-time";
import { useApi, useRefreshApi } from "@/lib/use-api";
import { AiBroadcasts, DeliveryLog } from "./AiHistory";
import { ChannelsTable } from "./ChannelsTable";
import { Compose, type Mode } from "./Compose";
import { Connections } from "./Connections";

const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  scheduled: { label: "Scheduled", variant: "info" }, sending: { label: "Sending", variant: "accent" }, sent: { label: "Sent", variant: "up" }, partial: { label: "Partly sent", variant: "warn" }, failed: { label: "Failed", variant: "down" }, cancelled: { label: "Cancelled", variant: "mute" },
};
const RECIPIENT: Record<string, string> = { queued: "Waiting", sending: "Sending", sent: "Sent", failed: "Failed", blocked: "Blocked the bot", unconfirmed: "Not confirmed", cancelled: "Cancelled" };
interface Row { id: string; text: string; files: number; status: string; scheduledAt: string; from: string; audience: string; total: number; sent: number; failed: number; blocked: number }
interface Detail {
  message: { id: string; text: string; media: { id: string; kind: string }[]; status: string; scheduledAt: string; createdBy: string; error: string | null; total: number; sent: number; failed: number; blocked: number; unconfirmed: number };
  rows: { id: string; name: string; kind: string; status: string; error: string | null }[];
  total: number; page: number; pageSize: number;
}
const State = ({ s }: { s: string }) => <Badge variant={STATUS[s]?.variant ?? "mute"}>{STATUS[s]?.label ?? s}</Badge>;
const columns: Column<Row>[] = [
  { key: "text", header: "Message", sortable: false, render: (r) => <div className="max-w-80"><p className="line-clamp-2">{r.text}</p><p className="text-xs text-warm-gray">{r.from}{r.files ? `, ${r.files} ${r.files === 1 ? "file" : "files"}` : ""}</p></div> },
  { key: "scheduledAt", header: "Time", sortable: true, render: (r) => fmtDateTime(r.scheduledAt) },
  { key: "status", header: "Status", sortable: true, render: (r) => <State s={r.status} /> },
  { key: "total", header: "Recipients", sortable: true, numeric: true },
  { key: "sent", header: "Sent", sortable: true, numeric: true },
  { key: "failed", header: "Failed", sortable: true, numeric: true, render: (r) => r.failed + r.blocked },
];

function MessageDrawer({ id, onClose, onChange }: { id: string; onClose: () => void; onChange: () => void }) {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const { data, error, reload } = useApi<Detail>(`/api/admin/messaging/messages/${id}?page=${page}`, {
    refetchInterval: (d) => (d?.message.status === "sending" ? 4000 : false),
  });
  const m = data?.message;
  const act = async (action: "cancel" | "retry") => {
    setBusy(true);
    try {
      await api(`/api/admin/messaging/messages/${id}`, { body: { action } });
      showToast(action === "cancel" ? "Message cancelled" : "Trying again", "success");
      onChange();
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy(false);
      setAsk(false);
      reload();
    }
  };
  return (
    <Drawer isOpen title="Message" description={m ? `${fmtDateTime(m.scheduledAt)}, by ${m.createdBy}` : undefined} onClose={onClose}
      footer={m && <>{["scheduled", "sending"].includes(m.status) && <Button variant="danger" onClick={() => setAsk(true)}>Cancel message</Button>}{m.failed > 0 && !["scheduled", "sending"].includes(m.status) && <Button loading={busy} onClick={() => act("retry")}>Try failed again</Button>}</>}>
      {error ? <ErrorState bare message={error} onRetry={reload} /> : !data || !m ? <Skeleton className="h-48" /> : (
        <div className="space-y-4 text-sm">
          <State s={m.status} />{m.error && <p className="text-red-600">{m.error}</p>}
          {m.media.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {m.media.map((f) => f.kind === "video" ? <video key={f.id} controls preload="none" src={`/api/admin/messaging/media/${f.id}`} className="w-full rounded-lg bg-ink-black" /> : (
                <img key={f.id} src={`/api/admin/messaging/media/${f.id}`} alt="Attached file" className="w-full rounded-lg" />
              ))}
            </div>
          )}
          {m.text && <p className="whitespace-pre-wrap break-words rounded-lg bg-stone-canvas p-3">{m.text}</p>}
          <p className="text-warm-gray">{m.total} recipients: {m.sent} sent, {m.failed} failed, {m.blocked} blocked the bot{m.unconfirmed ? `, ${m.unconfirmed} not confirmed` : ""}</p>
          {data.rows.length > 0 && <a className="font-medium text-blue-signal hover:underline" href={`/api/admin/messaging/messages/${id}?format=csv`}>Export recipients</a>}
          <ul className="divide-y divide-stone-border">{data.rows.map((r) => <li key={r.id} className="flex justify-between gap-3 py-2"><span className="min-w-0"><span className="block truncate">{r.name}</span>{r.error && <span className="text-xs text-warm-gray">{r.error}</span>}</span><span className="shrink-0 text-warm-gray">{RECIPIENT[r.status] ?? r.status}</span></li>)}</ul>
          {data.total > data.pageSize && <div className="flex items-center justify-between"><Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-xs text-warm-gray">Page {page} of {Math.ceil(data.total / data.pageSize)}</span><Button size="sm" variant="secondary" disabled={page * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>Next</Button></div>}
        </div>
      )}
      <ConfirmDialog isOpen={ask} title="Cancel this message?" message="People who already received it keep it. Nobody else gets it." confirmLabel="Cancel message" cancelLabel="Keep it" loading={busy} onCancel={() => setAsk(false)} onConfirm={() => void act("cancel")} />
    </Drawer>
  );
}

function CalendarView({ query, open }: { query: string; open: (id: string) => void }) {
  const today = dayOf(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState(today);
  const first = `${month}-01`;
  const next = addDays(first, 32).slice(0, 7);
  const last = addDays(`${next}-01`, -1);
  const p = new URLSearchParams(query);
  p.set("range", "custom");
  p.set("from", first);
  p.set("to", last);
  p.set("view", "calendar");
  const { data, error, loading, reload } = useApi<{ calendar: { id: string; text: string; status: string; scheduledAt: string; total: number }[] }>(`/api/admin/messaging/messages?${p}`);
  const byDay = new Map<string, NonNullable<typeof data>["calendar"]>();
  for (const m of data?.calendar ?? []) byDay.set(dayOf(m.scheduledAt), [...(byDay.get(dayOf(m.scheduledAt)) ?? []), m]);
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: Number(last.slice(8)) }, (_, i) => addDays(first, i))];
  const go = (m: string) => { setMonth(m); setDay(m === today.slice(0, 7) ? today : `${m}-01`); };
  const list = [...(byDay.get(day) ?? [])].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <Button size="sm" variant="ghost" iconOnly aria-label="Previous month" icon={<ChevronLeft className="size-4" />} onClick={() => go(addDays(first, -1).slice(0, 7))} />
        <p className="font-semibold">{new Date(`${first}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })} <span className="text-xs font-normal text-warm-gray">{APP_TZ_LABEL}</span></p>
        <Button size="sm" variant="ghost" iconOnly aria-label="Next month" icon={<ChevronRight className="size-4" />} onClick={() => go(next)} />
      </div>
      <div className={`grid grid-cols-7 gap-1 ${loading ? "opacity-60" : ""}`}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="py-1 text-center text-xs text-warm-gray">{d}</span>)}
        {cells.map((d, i) => d === null ? <span key={`x${i}`} /> : (
          <button key={d} type="button" aria-pressed={d === day} aria-label={`${fmtDay(d, true)}, ${byDay.get(d)?.length ?? 0} messages`} onClick={() => setDay(d)} className={`min-h-14 min-w-0 rounded-lg border p-1 text-left align-top sm:min-h-24 ${d === day ? "border-blue-signal bg-blue-signal/5" : "border-stone-border hover:bg-stone-canvas"}`}>
            <span className={`text-xs ${d === today ? "font-bold text-blue-signal" : ""}`}>{Number(d.slice(8))}</span>
            {(byDay.get(d)?.length ?? 0) > 0 && <span className="block text-xs font-medium text-blue-signal sm:hidden">{byDay.get(d)!.length}</span>}
            <span className="hidden sm:block">{(byDay.get(d) ?? []).slice(0, 2).map((m) => <span key={m.id} className="mt-1 block truncate rounded bg-stone-canvas px-1 text-xs">{fmtTime(m.scheduledAt)} {m.text}</span>)}{(byDay.get(d)?.length ?? 0) > 2 && <span className="text-xs text-warm-gray">+{byDay.get(d)!.length - 2} more</span>}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-4 text-sm font-semibold">{fmtDay(day, true)}</h3>
      {list.length ? <ul className="divide-y divide-stone-border">{list.map((m) => <li key={m.id}><button type="button" onClick={() => open(m.id)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:bg-stone-canvas"><span className="min-w-0 truncate">{fmtTime(m.scheduledAt)} {m.text}</span><State s={m.status} /></button></li>)}</ul> : <p className="py-3 text-sm text-warm-gray">No messages on this day.</p>}
    </Card>
  );
}

export type Role = "admin" | "subadmin" | "trader";
type Kind = "messages" | "ai" | "log";
type LogScope = { groupId?: string; partnerId?: string; broadcastId?: string };
const KINDS: Record<Kind, string> = { messages: "Messages", ai: "AI broadcasts", log: "AI delivery log" };

/**
 * Everything Telegram in one place. Admins get both ways of sending, sub-admins only direct messages
 * (AI broadcasts are not theirs), traders only AI broadcasts. The APIs enforce the same.
 */
export function MessagesClient({ role }: { role: Role }) {
  const trader = role === "trader";
  const direct = !trader;
  const ai = role !== "subadmin";
  const options = useOptions(direct);
  const { filters, set, query, tab } = useFilters();
  const [open, setOpen] = useState("");
  const [picked, setPicked] = useState<Kind | null>(null);
  const [logScope, setLogScope] = useState<LogScope>({});
  const refresh = useRefreshApi();
  const tabs = [
    { value: "compose", label: "New message" },
    ...(direct ? [{ value: "calendar", label: "Calendar" }] : []),
    { value: "history", label: "History" },
    { value: "connections", label: trader ? "Channels" : "Channels and bots" },
  ];
  const view = tabs.some((t) => t.value === tab) ? tab : "compose";
  const kinds: Kind[] = [...(direct ? (["messages"] as const) : []), ...(ai ? (["ai", "log"] as const) : [])];
  const kind = picked && kinds.includes(picked) ? picked : kinds[0];
  const statuses = Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }));

  const showHistory = (k: Kind, scope: LogScope = {}) => {
    setPicked(k);
    setLogScope(scope);
    set({ tab: "history" });
  };
  const sent = (mode: Mode) => {
    void refresh();
    showHistory(mode === "ai" ? "ai" : "messages");
  };
  const modes: Mode[] = [...(direct ? (["direct"] as const) : []), ...(ai ? (["ai"] as const) : [])];
  const waiting = direct && (!options.data || options.error) ? <Loading error={options.error} retry={options.reload} /> : null;

  return (
    <Shell>
      <PageHeader title="Messages" description="Write, send and schedule Telegram messages, and manage the channels they go to." />
      <Tabs value={view} onChange={(t) => { setLogScope({}); set({ tab: t === "compose" ? "" : t }); }} items={tabs} />
      {view === "compose" && (waiting ?? <Compose modes={modes} options={options.data ?? null} onSent={sent} />)}
      {view === "calendar" && (waiting ?? (
        <>
          <FilterBar options={options.data!} filters={filters} set={set} statuses={statuses} />
          <CalendarView query={query} open={setOpen} />
        </>
      ))}
      {view === "history" && (
        <>
          {kinds.length > 1 && <SegmentedControl value={kind} onChange={(k) => { setLogScope({}); setPicked(k); }} items={kinds.map((k) => ({ value: k, label: KINDS[k] }))} />}
          {kind === "ai" && <AiBroadcasts onOpenLog={(f) => showHistory("log", f)} />}
          {kind === "log" && <DeliveryLog initial={logScope} />}
          {kind === "messages" && (waiting ?? (
            <>
              <FilterBar options={options.data!} filters={filters} set={set} statuses={statuses} />
              <ServerTable<Row> url="/api/admin/messaging/messages" query={query} columns={columns} defaultSort="scheduledAt" empty="No messages in this period." onRowClick={(r) => setOpen(r.id)} searchPlaceholder="Search messages" tools={<Button size="sm" variant="ghost" iconOnly aria-label="Refresh" icon={<RefreshCw className="size-4" />} onClick={() => void refresh()} />} />
            </>
          ))}
        </>
      )}
      {view === "connections" && (trader ? (
        <ChannelsTable trader onOpenLog={(f) => showHistory("log", f)} />
      ) : (
        waiting ?? <Connections options={options.data!} onOpenLog={(f) => showHistory("log", f)} />
      ))}
      {open && <MessageDrawer key={open} id={open} onClose={() => setOpen("")} onChange={() => void refresh()} />}
    </Shell>
  );
}
