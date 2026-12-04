"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DatePickerTrigger,
  EmptyState,
  ErrorState,
  Input,
  NativeSelect,
  Pagination,
  Skeleton,
  StatTile,
  Switch,
  Tabs,
  Textarea,
} from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api, fmt } from "./api";

interface Def {
  key: string;
  type: "bool" | "int" | "enum" | "idlist";
  group: string;
  label: string;
  help: string;
  options?: string[];
  min?: number;
  max?: number;
  dangerous?: boolean;
}
type Values = Record<string, boolean | number | string | string[]>;
interface Audit {
  id: string;
  actor: string;
  action: string;
  key?: string;
  oldValue: unknown;
  newValue: unknown;
  ip?: string;
  createdAt: string;
}
interface Readiness {
  items: { key: string; label: string; present: boolean; required: boolean; hint?: string }[];
  ready: boolean;
  mock: boolean;
  stats: {
    lastWebhookAt: string | null;
    lastSentAt: string | null;
    queueDepth: number;
    failedJobs: number;
    tokensExpiringSoon: number;
    graphVersion: string;
  };
}
interface Acc {
  id: string;
  platform: string;
  username: string;
  owner: string;
  ownerId: string;
  status: string;
  tokenExpiresAt: string | null;
}

const TABS = ["Feature toggles", "Readiness", "Accounts", "Logs", "Limits", "Danger zone"] as const;
type ConsoleTab = (typeof TABS)[number];
const GROUPS: Record<string, string> = {
  master: "Master switch",
  platforms: "Platforms",
  triggers: "Triggers",
  features: "Features",
  safety: "Safety",
  rollout: "Rollout",
};

export function AdminConsole() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<ConsoleTab>("Feature toggles");
  return (
    <div className="space-y-6">
      <Tabs<ConsoleTab>
        value={tab}
        onChange={setTab}
        items={TABS.map((t) => ({ value: t, label: t }))}
      />
      {tab === "Feature toggles" && <Toggles mode="toggles" toast={showToast} />}
      {tab === "Limits" && <Toggles mode="limits" toast={showToast} />}
      {tab === "Readiness" && <ReadinessTab />}
      {tab === "Accounts" && <AccountsTab toast={showToast} />}
      {tab === "Logs" && <LogsTab toast={showToast} />}
      {tab === "Danger zone" && <DangerTab toast={showToast} />}
    </div>
  );
}

type Toast = (m: string, t?: "success" | "error" | "info") => void;

function Toggles({ mode, toast }: { mode: "toggles" | "limits"; toast: Toast }) {
  const [defs, setDefs] = useState<Def[]>([]);
  const [values, setValues] = useState<Values>({});
  const [audit, setAudit] = useState<Audit[]>([]);
  const [production, setProduction] = useState(true);
  const [missing, setMissing] = useState<{ key: string; label: string }[] | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await api<{ defs: Def[]; values: Values; audit: Audit[]; production: boolean }>("settings", { admin: true });
    if (r.ok) {
      setDefs(r.data.defs);
      setValues(r.data.values);
      setAudit(r.data.audit);
      setProduction(r.data.production);
      setLoaded(true);
    } else {
      setError(r.data.error ?? "Failed to load settings");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (key: string, value: unknown, override = false) => {
    const r = await api<{ missing?: { key: string; label: string }[] }>("settings", {
      method: "PUT",
      body: { key, value, override },
      admin: true,
    });
    if (!r.ok) {
      if (r.status === 409 && r.data.missing) setMissing(r.data.missing);
      toast(r.data.error ?? "Failed", "error");
      return;
    }
    setMissing(null);
    toast("Saved");
    void load();
  };

  const toggle = async (d: Def, v: boolean) => {
    if (
      d.dangerous &&
      !window.confirm(
        v
          ? `Turn ON "${d.label}"?`
          : `Turn OFF "${d.label}"? ${
              d.key === "autodm.enabled" ? "The whole AutoDM feature goes dark for all users." : "No messages will be sent until it is turned on again."
            }`
      )
    ) {
      return;
    }
    void save(d.key, v);
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!loaded) return <Skeleton className="h-64 rounded-2xl" />;

  const shown = defs.filter((d) =>
    mode === "limits" ? d.group === "limits" || d.group === "retention" : d.group !== "limits" && d.group !== "retention"
  );
  const groups = [...new Set(shown.map((d) => d.group))];

  return (
    <div className="space-y-5">
      {missing && (
        <Card className="space-y-2.5 border-down-border bg-down-bg/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-down">
            <AlertTriangle className="size-4" strokeWidth={1.75} aria-hidden="true" /> AutoDM cannot be turned on yet. Missing:
          </div>
          <ul className="list-disc pl-5 text-sm text-ink-body">
            {missing.map((m) => (
              <li key={m.key}>
                <code className="font-mono text-xs">{m.key}</code> – {m.label}
              </li>
            ))}
          </ul>
          {!production && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => window.confirm("Developer override: turn AutoDM on although envs are missing? (non-production only)") && void save("autodm.enabled", true, true)}
            >
              Developer override
            </Button>
          )}
        </Card>
      )}

      {groups.map((g) => (
        <Card key={g} className="space-y-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-mute">
            {mode === "limits" ? (g === "limits" ? "Limits" : "Retention") : GROUPS[g]}
          </div>
          {shown
            .filter((d) => d.group === g)
            .map((d) => (
              <div key={d.key} className="space-y-2 border-t border-hairline pt-4 first:border-0 first:pt-0">
                {d.type === "bool" ? (
                  <Switch checked={values[d.key] === true} onChange={(v) => toggle(d, v)} label={d.label} description={d.help} />
                ) : (
                  <div className="space-y-2">
                    <div>
                      <div className="text-sm font-medium text-ink">{d.label}</div>
                      <div className="text-xs text-mute">{d.help}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {d.type === "enum" ? (
                        <NativeSelect
                          aria-label={d.label}
                          value={String(values[d.key])}
                          onChange={(e) => void save(d.key, e.target.value)}
                          className="max-w-xs"
                        >
                          {d.options?.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </NativeSelect>
                      ) : d.type === "int" ? (
                        <>
                          <Input
                            type="number"
                            className="max-w-40"
                            min={d.min}
                            max={d.max}
                            value={draft[d.key] ?? String(values[d.key])}
                            onChange={(e) => setDraft({ ...draft, [d.key]: e.target.value })}
                          />
                          <Button size="sm" onClick={() => void save(d.key, Number(draft[d.key] ?? values[d.key]))}>
                            Save
                          </Button>
                        </>
                      ) : (
                        <>
                          <Textarea
                            className="max-w-md font-mono text-xs"
                            rows={3}
                            value={draft[d.key] ?? (values[d.key] as string[]).join("\n")}
                            onChange={(e) => setDraft({ ...draft, [d.key]: e.target.value })}
                          />
                          <Button
                            size="sm"
                            onClick={() =>
                              void save(
                                d.key,
                                (draft[d.key] ?? (values[d.key] as string[]).join("\n"))
                                  .split(/\s+/)
                                  .filter(Boolean)
                              )
                            }
                          >
                            Save
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                <div className="font-mono text-[11px] text-faint">{d.key}</div>
              </div>
            ))}
        </Card>
      ))}

      {mode === "toggles" && (
        <Card className="overflow-hidden p-0">
          <div className="border-b border-hairline px-5 py-4">
            <CardHeader title="Audit trail" description="Recent configuration updates" />
          </div>
          {audit.length === 0 ? (
            <div className="px-4 py-2">
              <EmptyState title="No changes yet" description="Changes to AutoDM toggles and limits are logged here." bare />
            </div>
          ) : (
            <div className="max-h-[60vh] overflow-auto">
              <table className="w-full border-separate border-spacing-0 text-left text-xs tabular-nums">
                <thead>
                  <tr>
                    <th scope="col" className="sticky left-0 top-0 z-[3] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">When</th>
                    <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Who</th>
                    <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Action</th>
                    <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Key</th>
                    <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Change</th>
                    <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((a) => (
                    <tr key={a.id} className="group">
                      <td className="sticky left-0 z-[1] whitespace-nowrap border-b border-stone-border bg-pure-white px-3 py-2 text-warm-gray tabular-nums group-hover:bg-stone-canvas">{fmt(a.createdAt)}</td>
                      <td className="border-b border-stone-border bg-pure-white px-3 py-2 font-medium text-ink-black group-hover:bg-stone-canvas">{a.actor}</td>
                      <td className="border-b border-stone-border bg-pure-white px-3 py-2 group-hover:bg-stone-canvas">{a.action}</td>
                      <td className="border-b border-stone-border bg-pure-white px-3 py-2 font-mono group-hover:bg-stone-canvas">{a.key}</td>
                      <td className="border-b border-stone-border bg-pure-white px-3 py-2 font-mono text-warm-gray group-hover:bg-stone-canvas">
                        {JSON.stringify(a.oldValue)} → {JSON.stringify(a.newValue)}
                      </td>
                      <td className="border-b border-stone-border bg-pure-white px-3 py-2 font-mono text-warm-gray group-hover:bg-stone-canvas">{a.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function ReadinessTab() {
  const [r, setR] = useState<Readiness | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const x = await api<Readiness>("readiness", { admin: true });
    if (x.ok) setR(x.data as Readiness);
    else setError(x.data.error ?? "Could not load readiness status");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!r) return <Skeleton className="h-64 rounded-2xl" />;

  const s = r.stats;
  const stat: [string, string][] = [
    ["Last webhook received", fmt(s.lastWebhookAt)],
    ["Last successful DM", fmt(s.lastSentAt)],
    ["Queue depth", String(s.queueDepth)],
    ["Failed jobs", String(s.failedJobs)],
    ["Tokens expiring soon", String(s.tokensExpiringSoon)],
    ["Graph API version", s.graphVersion],
  ];

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-ink">Environment checklist</h3>
          {r.ready ? <Badge variant="up" dot>Ready</Badge> : <Badge variant="down" dot>Not ready</Badge>}
          {r.mock && <Badge variant="mute">Mock mode</Badge>}
        </div>
        <ul className="space-y-2 text-sm">
          {r.items.map((i) => (
            <li key={i.key} className="flex items-start gap-2.5">
              {i.present ? (
                <Check className="mt-0.5 size-4 shrink-0 text-up" strokeWidth={2} aria-hidden="true" />
              ) : (
                <X className={`mt-0.5 size-4 shrink-0 ${i.required ? "text-down" : "text-faint"}`} strokeWidth={2} aria-hidden="true" />
              )}
              <span>
                <code className="font-mono text-xs text-ink">{i.key}</code>{" "}
                <span className="text-mute">– {i.label}{i.required ? "" : " (optional)"}</span>
                {!i.present && i.hint && <span className="block text-xs text-faint">{i.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
        <div className="text-xs text-faint">Values are never shown here.</div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stat.map(([l, v]) => (
          <StatTile key={l} label={l} value={v} />
        ))}
      </div>
    </div>
  );
}

function AccountsTab({ toast }: { toast: Toast }) {
  const [rows, setRows] = useState<Acc[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await api<{ accounts: Acc[] }>("accounts?limit=100", { admin: true });
    if (r.ok) setRows(r.data.accounts);
    else setError(r.data.error ?? "Failed to load accounts");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (a: Acc, action: string) => {
    if (action !== "enable" && !window.confirm(`${action} @${a.username}?`)) return;
    const r = await api(`accounts/${a.id}/${action}`, { method: "POST", admin: true });
    toast(r.ok ? "Done" : r.data.error ?? "Failed", r.ok ? "success" : "error");
    void load();
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!rows) return <Skeleton className="h-44 rounded-2xl" />;

  return (
    <Card className="overflow-hidden p-0">
      {rows.length === 0 ? (
        <div className="px-4 py-2">
          <EmptyState title="No accounts connected" description="Connected Instagram and Facebook partner accounts appear here." bare />
        </div>
      ) : (
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full border-separate border-spacing-0 text-left text-sm tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 top-0 z-[3] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Account</th>
                <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Owner</th>
                <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Platform</th>
                <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Status</th>
                <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Token expires</th>
                <th scope="col" className="sticky top-0 z-[2] h-10 whitespace-nowrap border-b border-stone-border bg-stone-canvas px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-warm-gray">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="group">
                  <td className="sticky left-0 z-[1] border-b border-stone-border bg-pure-white px-3 py-2.5 font-medium text-ink-black group-hover:bg-stone-canvas">@{a.username}</td>
                  <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 text-ink-black group-hover:bg-stone-canvas">{a.owner}</td>
                  <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 capitalize text-warm-gray group-hover:bg-stone-canvas">{a.platform}</td>
                  <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 group-hover:bg-stone-canvas">
                    <Badge variant={a.status === "active" ? "up" : "down"} dot>
                      {a.status}
                    </Badge>
                  </td>
                  <td className="border-b border-stone-border bg-pure-white px-3 py-2.5 text-xs text-warm-gray tabular-nums group-hover:bg-stone-canvas">{fmt(a.tokenExpiresAt)}</td>
                  <td className="space-x-2 whitespace-nowrap border-b border-stone-border bg-pure-white px-3 py-2.5 text-right group-hover:bg-stone-canvas">
                    {a.status === "disabled_by_admin" ? (
                      <Button size="sm" variant="secondary" onClick={() => act(a, "enable")}>
                        Enable
                      </Button>
                    ) : (
                      a.status !== "revoked" && (
                        <Button size="sm" variant="secondary" onClick={() => act(a, "disable")}>
                          Disable
                        </Button>
                      )
                    )}
                    {a.status !== "revoked" && (
                      <Button size="sm" variant="danger" onClick={() => act(a, "disconnect")}>
                        Force disconnect
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

interface LogRow {
  id: string;
  [k: string]: unknown;
}

function LogsTab({ toast }: { toast: Toast }) {
  const [type, setType] = useState("runs");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    setError(null);
    const p = new URLSearchParams({ type, page: String(page), limit: "25" });
    if (status) p.set("status", status);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    const r = await api<{ rows: LogRow[]; pagination: { total: number } }>(`logs?${p}`, { admin: true });
    if (r.ok) {
      setRows(r.data.rows);
      setTotal(r.data.pagination.total);
    } else {
      setError(r.data.error ?? "Failed to load logs");
    }
  }, [type, status, from, to, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const replay = async (id: string) => {
    const r = await api<{ status?: string }>(`runs/${id}/replay`, { method: "POST", admin: true });
    toast(r.ok ? `Replayed: ${r.data.status}` : r.data.error ?? "Failed", r.ok ? "success" : "error");
    void load();
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <NativeSelect
          aria-label="Log type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setStatus("");
            setPage(1);
          }}
          className="w-44"
        >
          <option value="runs">Automation runs</option>
          <option value="events">Webhook events</option>
          <option value="audit">Audit log</option>
        </NativeSelect>

        {type !== "audit" && (
          <NativeSelect
            aria-label="Log status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-52"
          >
            <option value="">All statuses</option>
            {(type === "runs"
              ? [
                  "pending",
                  "sent",
                  "failed",
                  "skipped_sending_disabled",
                  "skipped_window_expired",
                  "skipped_already_sent",
                  "skipped_daily_cap",
                  "skipped_feature_disabled",
                  "skipped_account_inactive",
                  "skipped_master_disabled",
                ]
              : ["received", "queued", "processed", "ignored", "failed"]
            ).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        )}

        {type !== "audit" && (
          <>
            <DatePickerTrigger label="From" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
            <DatePickerTrigger label="To" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          </>
        )}

        <span className="ml-auto text-xs font-medium text-mute tabular-nums">{total.toLocaleString()} rows</span>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !rows ? (
        <div className="space-y-2">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="Nothing here" description="No log records found for these filters." />
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => (
            <Card key={r.id} className="space-y-1.5 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    String(r.status ?? "").startsWith("skipped")
                      ? "mute"
                      : r.status === "sent" || r.status === "processed"
                      ? "up"
                      : r.status === "failed"
                      ? "down"
                      : "accent"
                  }
                >
                  {String(r.status ?? r.action)}
                </Badge>
                <span className="text-mute tabular-nums">{fmt(String(r.createdAt ?? r.receivedAt))}</span>
                <span className="font-semibold text-ink">{String(r.action ?? r.eventType ?? "")}</span>
                {Boolean(r.username) && <span className="text-ink-body">@{String(r.username)}</span>}
                {Boolean(r.errorCode) && <span className="font-medium text-down">{String(r.errorCode)}</span>}
                {r.status === "skipped_sending_disabled" && (
                  <Button size="sm" variant="secondary" onClick={() => replay(r.id)}>
                    Replay
                  </Button>
                )}
              </div>
              {Boolean(r.errorMessage || r.error || r.note) && (
                <div className="text-mute">{String(r.errorMessage || r.error || r.note)}</div>
              )}
              {type === "audit" && (
                <div className="text-mute">
                  {String(r.actor)} · {String(r.action)} {String(r.key ?? "")}: {JSON.stringify(r.oldValue)} →{" "}
                  {JSON.stringify(r.newValue)}
                </div>
              )}
              {Boolean(r.payload || r.response) && (
                <details>
                  <summary className="cursor-pointer font-medium text-blue-edge">Payload (redacted)</summary>
                  <pre className="mt-1.5 max-h-60 overflow-auto rounded-[6px] border border-stone-border bg-stone-canvas p-3 font-mono text-[11px] text-ink-black">
                    {JSON.stringify(r.payload ?? r.response, null, 2)}
                  </pre>
                </details>
              )}
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={Math.max(1, Math.ceil(total / 25))}
        total={total}
        pageSize={25}
        onPageChange={setPage}
      />
    </div>
  );
}

function DangerTab({ toast }: { toast: Toast }) {
  const [owner, setOwner] = useState("");
  const [confirm, setConfirm] = useState("");

  const pauseAll = async () => {
    if (!window.confirm("Pause ALL active automations for ALL users?")) return;
    const r = await api<{ paused: number }>("pause-all", { method: "POST", admin: true });
    toast(r.ok ? `Paused ${r.data.paused}` : r.data.error ?? "Failed", r.ok ? "success" : "error");
  };

  const purge = async () => {
    if (!window.confirm("Permanently delete ALL AutoDM data for this partner? This cannot be undone.")) return;
    const r = await api("purge-user", {
      method: "POST",
      body: { ownerId: owner.trim(), confirm: confirm.trim() },
      admin: true,
    });
    toast(r.ok ? "Data purged" : r.data.error ?? "Failed", r.ok ? "success" : "error");
  };

  const runNow = async () => {
    const r = await api("run-scheduled", { method: "POST", admin: true });
    toast(r.ok ? "Scheduler ran" : r.data.error ?? "Failed", r.ok ? "success" : "error");
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="text-sm font-semibold text-ink">Run the scheduler now</div>
        <p className="text-xs text-mute">
          Drains the job queue, refreshes expiring tokens and applies retention. Normally called by your cron every minute.
        </p>
        <Button variant="secondary" size="sm" onClick={runNow}>
          Run now
        </Button>
      </Card>

      <Card className="space-y-3 border-down-border">
        <div className="text-sm font-semibold text-down">Pause all automations</div>
        <p className="text-xs text-mute">Sets every active automation to paused. Users must reactivate them.</p>
        <Button variant="danger" size="sm" onClick={pauseAll}>
          Pause all automations
        </Button>
      </Card>

      <Card className="space-y-3 border-down-border">
        <div className="text-sm font-semibold text-down">Purge AutoDM data for a partner</div>
        <p className="text-xs text-mute">
          Deletes accounts, automations, runs, leads, conversations and messages for one partner id.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Partner id (24 characters)" value={owner} onChange={(e) => setOwner(e.target.value)} />
          <Input placeholder="Type the partner id again to confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <Button variant="danger" size="sm" disabled={owner.trim().length !== 24 || owner.trim() !== confirm.trim()} onClick={purge}>
          Purge data
        </Button>
      </Card>
    </div>
  );
}
