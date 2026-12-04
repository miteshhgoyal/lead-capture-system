"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, MessageSquare } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  SearchInput,
  SegmentedControl,
  Skeleton,
  StatTile,
} from "@/components/admin/AdminPrimitives";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { PortalStackedBarChart } from "@/components/portal/PortalCharts";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { api, fmt } from "./api";

/* ── Leads ───────────────────────────────────────────────────────────────── */
interface Lead {
  id: string;
  username: string;
  externalUserId: string;
  email: string;
  source: string;
  capturedAt: string;
  automation: string;
  account: string;
}

export function LeadsView() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [hasEmail, setHasEmail] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDq(q.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (dq) p.set("q", dq);
    if (hasEmail) p.set("hasEmail", hasEmail);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p;
  }, [dq, hasEmail, from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const p = new URLSearchParams(query);
    p.set("page", String(page));
    p.set("limit", String(limit));
    const r = await api<{ leads: Lead[]; pagination: { total: number } }>(`leads?${p}`);
    if (!r.ok) setError(r.status === 403 || r.status === 404 ? "Lead capture is currently unavailable." : r.data.error ?? "Failed to load leads");
    else {
      setRows(r.data.leads ?? []);
      setTotal(r.data.pagination?.total ?? 0);
    }
    setLoading(false);
  }, [query, page, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  const cols: Column<Lead>[] = [
    { key: "username", header: "Instagram user", render: (r) => <span className="font-medium text-ink">{r.username ? `@${r.username}` : r.externalUserId}</span> },
    { key: "email", header: "Email", render: (r) => (r.email ? <span className="font-mono text-xs text-ink-body">{r.email}</span> : <span className="text-faint">–</span>) },
    { key: "source", header: "Source", render: (r) => <Badge variant="mute">{r.source.replace(/_/g, " ")}</Badge> },
    { key: "automation", header: "Automation" },
    { key: "account", header: "Account", render: (r) => <span className="text-mute">@{r.account}</span> },
    { key: "capturedAt", header: "Captured", render: (r) => <span className="whitespace-nowrap text-xs text-mute tabular-nums">{fmt(r.capturedAt)}</span> },
  ];

  const clear = () => {
    setQ("");
    setDq("");
    setHasEmail("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const dmFilters: UnifiedFilterDef[] = [
    {
      kind: "select",
      key: "hasEmail",
      label: "Email",
      emptyValue: "",
      emptyLabel: "All emails",
      value: hasEmail,
      onChange: (v) => {
        setHasEmail(v);
        setPage(1);
      },
      options: [
        { value: "yes", label: "Has email" },
        { value: "no", label: "No email" },
      ],
    },
    {
      kind: "daterange",
      key: "captured",
      label: "Captured",
      from,
      to,
      onChange: (f, t) => {
        setFrom(f);
        setTo(t);
        setPage(1);
      },
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable<Lead>
        columns={cols}
        data={rows}
        total={total}
        page={page}
        pageSize={limit}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        getRowId={(r) => r.id}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setLimit(n);
          setPage(1);
        }}
        search={q}
        onSearchChange={setQ}
        searchPlaceholder="Search username or email…"
        tools={
          <a href={`/api/autodm/leads/export?${query}`} download>
            <Button size="sm" variant="soft" icon={<Download className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}>
              Export Data
            </Button>
          </a>
        }
        toolbar={<UnifiedFilterBar filters={dmFilters} onClearAll={clear} />}
        emptyMessage="No leads yet. They appear when an automation replies to someone."
      />
    </div>
  );
}

/* ── Conversations ───────────────────────────────────────────────────────── */
interface Conv {
  id: string;
  username: string;
  externalUserId: string;
  lastInboundAt: string | null;
  lastOutboundAt: string | null;
  windowOpen: boolean;
}
interface Msg {
  id: string;
  direction: "inbound" | "outbound";
  content: string;
  createdAt: string;
}

export function ConversationsView() {
  const [list, setList] = useState<Conv[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [thread, setThread] = useState<{ username: string; messages: Msg[] } | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async (searchTerm: string) => {
    setError(null);
    const r = await api<{ conversations: Conv[] }>(`conversations?limit=50${searchTerm ? `&q=${encodeURIComponent(searchTerm)}` : ""}`);
    if (!r.ok) setError(r.data.error ?? "Failed to load");
    else setList(r.data.conversations ?? []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void loadList(q), 250);
    return () => clearTimeout(t);
  }, [q, loadList]);

  useEffect(() => {
    if (!sel) return;
    void (async () => {
      const r = await api<{ conversation: { username: string }; messages: Msg[] }>(`conversations/${sel}`);
      if (r.ok) setThread({ username: r.data.conversation.username, messages: r.data.messages });
    })();
  }, [sel]);

  if (error) return <ErrorState message={error} onRetry={() => void loadList(q)} />;

  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <Card className="space-y-3 p-3.5">
        <SearchInput placeholder="Search username…" value={q} onClear={() => setQ("")} onChange={(e) => setQ(e.target.value)} />
        {!list ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : list.length === 0 ? (
          <div className="p-6 text-center text-sm text-mute">No conversations yet.</div>
        ) : (
          <ul className="max-h-[62vh] space-y-1 overflow-y-auto">
            {list.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setSel(c.id)}
                  className={`w-full rounded-[6px] px-3 py-2.5 text-left text-sm transition ${
                    sel === c.id ? "bg-blue-wash/45 font-medium text-ink-black" : "hover:bg-stone-canvas"
                  }`}
                >
                  <div className="font-semibold text-ink">{c.username ? `@${c.username}` : c.externalUserId}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-mute">
                    <span className={c.windowOpen ? "font-medium text-up" : "text-mute"}>
                      {c.windowOpen ? "24h window open" : "window closed"}
                    </span>
                    <span>· {fmt(c.lastInboundAt ?? c.lastOutboundAt)}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="min-h-80 p-5">
        {!sel ? (
          <EmptyState
            title="Select a conversation"
            description="Read-only history of what was received and sent."
            icon={<MessageSquare className="size-5" strokeWidth={1.5} aria-hidden="true" />}
            bare
          />
        ) : !thread ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ml-auto h-12 w-2/3" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border-b border-hairline pb-3 text-sm font-semibold text-ink">
              {thread.username ? `@${thread.username}` : "Conversation"}
            </div>
            <div className="space-y-3">
              {thread.messages.map((m) => (
                <div key={m.id} className={`flex ${m.direction === "outbound" ? "justify-end" : ""}`}>
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-[10px] px-3.5 py-2.5 text-sm ${
                      m.direction === "outbound"
                        ? "bg-soot text-pure-white"
                        : "border border-stone-border bg-stone-canvas text-ink-black"
                    }`}
                  >
                    {m.content}
                    <div className={`mt-1 text-[11px] ${m.direction === "outbound" ? "text-pure-white/75" : "text-warm-gray"}`}>
                      {fmt(m.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ── Analytics ───────────────────────────────────────────────────────────── */
interface Analytics {
  days: number;
  totals: { sent: number; failed: number; skipped: number; leads: number; clicks: number; replies: number };
  byDay: { day: string; sent: number; failed: number; skipped: number }[];
  byAutomation: { id: string; name: string; sent: number; failed: number; skipped: number }[];
}

const DAY_OPTIONS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
] as const;

export function AnalyticsView() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setData(null);
    setError(null);
    const r = await api<Analytics>(`analytics?days=${days}`);
    if (!r.ok) {
      setError(r.status === 403 || r.status === 404 ? "Analytics is currently unavailable." : r.data.error ?? "Failed to load");
    } else {
      setData(r.data as Analytics);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!data) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const tiles: [string, number][] = [
    ["Sent", data.totals.sent],
    ["Failed", data.totals.failed],
    ["Skipped", data.totals.skipped],
    ["Replies received", data.totals.replies],
    ["Link clicks", data.totals.clicks],
    ["Leads", data.totals.leads],
  ];

  const stackedData = data.byDay.map((d) => ({
    label: d.day.slice(5),
    fullLabel: d.day,
    segments: [
      { key: "sent", label: "Sent", value: d.sent, color: "bg-up" },
      { key: "failed", label: "Failed", value: d.failed, color: "bg-down" },
      { key: "skipped", label: "Skipped", value: d.skipped, color: "bg-hairline-strong" },
    ],
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <SegmentedControl
          value={String(days)}
          onChange={(v) => setDays(Number(v))}
          items={DAY_OPTIONS}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([l, v]) => (
          <StatTile key={l} label={l} value={v.toLocaleString()} />
        ))}
      </div>

      <Card className="space-y-4">
        <CardHeader
          title="Messages per day"
          description={`Daily AutoDM delivery outcomes (last ${days} days)`}
        />
        <PortalStackedBarChart
          data={stackedData}
          legend={[
            { key: "sent", label: "Sent", colorClass: "bg-up" },
            { key: "failed", label: "Failed", colorClass: "bg-down" },
            { key: "skipped", label: "Skipped", colorClass: "bg-hairline-strong" },
          ]}
          height={210}
        />
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-hairline px-5 py-4">
          <CardHeader title="By automation" description="Breakdown of sent, failed, and skipped deliveries per rule" />
        </div>
        {data.byAutomation.length === 0 ? (
          <div className="px-4 py-2">
            <EmptyState title="Nothing yet" description="Metrics appear once automations trigger." bare />
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full border-separate border-spacing-0 text-left text-sm tabular-nums">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 top-0 z-[3] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">
                    Automation
                  </th>
                  <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-warm-gray">
                    Sent
                  </th>
                  <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-warm-gray">
                    Failed
                  </th>
                  <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-warm-gray">
                    Skipped
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.byAutomation.map((a) => (
                  <tr key={a.id} className="group">
                    <td className="sticky left-0 z-[1] border-b border-stone-border bg-pure-white px-4 py-2.5 font-medium text-ink-black group-hover:bg-stone-canvas">
                      {a.name}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-4 py-2.5 text-right font-mono font-semibold text-up tabular-nums group-hover:bg-stone-canvas">
                      {a.sent}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-4 py-2.5 text-right font-mono font-semibold text-down tabular-nums group-hover:bg-stone-canvas">
                      {a.failed}
                    </td>
                    <td className="border-b border-stone-border bg-pure-white px-4 py-2.5 text-right font-mono text-warm-gray tabular-nums group-hover:bg-stone-canvas">
                      {a.skipped}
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
