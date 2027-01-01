"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, Info, Plug, Trash2 } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Skeleton,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api, fmt } from "./api";

interface Account {
  id: string;
  platform: "instagram" | "facebook";
  username: string;
  displayName: string | null;
  profilePictureUrl: string | null;
  status: string;
  tokenExpiresAt: string | null;
  lastError: string | null;
  activeAutomations: number;
}
interface Features {
  instagram: boolean;
  facebook: boolean;
  oauth: boolean;
  sending: boolean;
  mock: boolean;
  limits: { maxAccounts: number };
}
interface Note {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
  active: { label: "Connected", variant: "up" },
  token_expired: { label: "Reconnect needed", variant: "down" },
  disabled_by_admin: { label: "Disabled by admin", variant: "mute" },
  error: { label: "Error", variant: "down" },
};

export function Overview() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [features, setFeatures] = useState<Features | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const [a, f, n] = await Promise.all([
      api<{ accounts: Account[] }>("accounts"),
      api<{ features: Features }>("features"),
      api<{ notifications: Note[] }>("notifications"),
    ]);
    if (!a.ok) {
      setError(a.data.error ?? "Could not load your accounts.");
      return;
    }
    setNowMs(Date.now());
    setAccounts(a.data.accounts ?? []);
    setFeatures(f.data.features ?? null);
    setNotes(n.data.notifications ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const disconnect = async (a: Account) => {
    if (!window.confirm(`Disconnect @${a.username}? Its automations will be paused.`)) return;
    const r = await api(`accounts/${a.id}`, { method: "DELETE" });
    showToast(r.ok ? "Account disconnected" : r.data.error ?? "Failed", r.ok ? "success" : "error");
    void load();
  };

  const markRead = async () => {
    await api("notifications/read", { method: "POST" });
    void load();
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!accounts) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      </div>
    );
  }

  const unread = notes.filter((n) => !n.read);

  return (
    <div className="space-y-6">
      {features?.mock && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-info-border bg-info-bg p-4 text-sm text-info">
          <Info className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Mock mode is on: no real Meta account is contacted. Connecting creates a demo account.</span>
        </div>
      )}

      {features && !features.sending && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-warn-border bg-warn-bg p-4 text-sm text-warn">
          <AlertTriangle className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Sending is temporarily paused by the administrator. Events are recorded but no messages go out.</span>
        </div>
      )}

      {unread.length > 0 && (
        <Card className="space-y-2.5 border-blue-edge/35 bg-blue-wash/35">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-black">
              <Bell className="size-4 text-blue-signal" strokeWidth={1.35} aria-hidden="true" />
              Notices
            </span>
            <button type="button" onClick={markRead} className="text-xs font-medium text-blue-edge hover:underline">
              Mark as read
            </button>
          </div>
          <div className="space-y-1.5">
            {unread.map((n) => (
              <div key={n.id} className="text-sm text-ink-black">
                {n.message} <span className="text-xs text-warm-gray">{fmt(n.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-4">
        <CardHeader
          title="How AutoDM works"
          description="Compliant engagement-triggered messaging for Instagram & Facebook"
          actionLabel="Automations"
          actionHref="/autodm/automations"
        />
        <ul className="grid gap-3 sm:grid-cols-3">
          {[
            "Only Instagram Professional (Business or Creator) accounts can be connected.",
            "Replies only to people who interact first: a comment, a story reply/mention, or a message. No cold or bulk DMs.",
            "A comment can get one private reply within 7 days. Normal DM replies are allowed within 24 hours of their last message.",
          ].map((rule, idx) => (
            <li key={idx} className="flex items-start gap-2.5 rounded-[10px] border border-stone-border bg-stone-canvas p-3.5 text-xs leading-relaxed text-ink-black">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-signal" strokeWidth={1.35} aria-hidden="true" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {features?.instagram && features.oauth && (
          <Link href="/api/autodm/connect/instagram" prefetch={false}>
            <Button>Connect Instagram</Button>
          </Link>
        )}
        {features?.facebook && features.oauth && (
          <Link href="/api/autodm/connect/facebook" prefetch={false}>
            <Button variant="secondary">Connect Facebook Page</Button>
          </Link>
        )}
        {features && !features.oauth && <span className="text-sm text-warm-gray">New connections are currently disabled.</span>}
        {/* The only way to these screens: AutoDM has no sidebar entry. */}
        <nav aria-label="AutoDM pages" className="flex flex-wrap gap-x-5 gap-y-2 sm:ml-auto">
          {[["Automations", "automations"], ["Leads", "leads"], ["Conversations", "conversations"], ["Analytics", "analytics"]].map(([label, page]) => (
            <Link key={page} href={`/autodm/${page}`} className="inline-flex items-center gap-1 text-sm font-medium text-blue-edge hover:underline">
              {label} <ArrowRight className="size-4" strokeWidth={1.35} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>

      {accounts.length === 0 ? (
        <EmptyState
          title="No account connected yet"
          description="Connect your Instagram Professional account to start building automations."
          icon={<Plug className="size-5" strokeWidth={1.5} aria-hidden="true" />}
          action={
            features?.instagram && features.oauth ? (
              <Link href="/api/autodm/connect/instagram" prefetch={false}>
                <Button size="sm">Connect Instagram</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {accounts.map((a) => {
            const st = STATUS[a.status] ?? { label: a.status, variant: "mute" as const };
            const expSoon = Boolean(
              nowMs !== null && a.tokenExpiresAt && new Date(a.tokenExpiresAt).getTime() - nowMs < 7 * 86400000
            );
            return (
              <Card key={a.id} className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <Avatar src={a.profilePictureUrl} name={a.username} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-ink">@{a.username}</div>
                    <div className="text-xs capitalize text-mute">
                      {a.platform}
                      {a.displayName ? ` · ${a.displayName}` : ""}
                    </div>
                  </div>
                  <Badge variant={st.variant} dot>
                    {st.label}
                  </Badge>
                </div>

                {a.status === "token_expired" && (
                  <div className="rounded-lg border border-down-border bg-down-bg px-3 py-2 text-xs font-medium text-down">
                    The connection expired. Reconnect to resume your paused automations.
                  </div>
                )}
                {a.status === "active" && expSoon && (
                  <div className="rounded-lg border border-warn-border bg-warn-bg px-3 py-2 text-xs font-medium text-warn">
                    Connection expires {fmt(a.tokenExpiresAt)} unless refreshed automatically.
                  </div>
                )}
                {a.lastError && a.status !== "active" && <div className="text-xs text-mute">{a.lastError}</div>}

                <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs text-mute">
                  <span className="font-medium text-ink-body tabular-nums">
                    {a.activeAutomations} active automation{a.activeAutomations === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    onClick={() => disconnect(a)}
                    className="inline-flex items-center gap-1.5 font-semibold text-down hover:underline"
                  >
                    <Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> Disconnect
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
