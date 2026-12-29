"use client";

import { useDeferredValue, useState } from "react";
import { AlertTriangle, Unlink } from "lucide-react";
import { Badge, Button, NativeSelect, StatTile } from "@/components/admin/AdminPrimitives";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { UnifiedFilterBar, type UnifiedFilterDef } from "@/components/ui/UnifiedFilterBar";
import { api, type Options } from "@/components/hub/kit";
import { useApi } from "@/lib/use-api";
import { ago, fmt } from "./format";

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
  /** Connected by the team, so an admin chooses its partner. */
  managed: boolean;
  ownBot: boolean;
  failed: number;
  pending: number;
  sent24h: number;
}

/** Every connected chat with its partner and delivery numbers. Admins assign partners and disconnect; traders only read. */
export function ChannelsTable({ trader, partners, onOpenLog }: { trader: boolean; partners?: Options["partners"]; onOpenLog: (f: { groupId: string }) => void }) {
  const { showToast } = useToast();
  const [toDisconnect, setToDisconnect] = useState<ChannelRow | null>(null);
  const [forceTarget, setForceTarget] = useState<ChannelRow | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [status, setStatus] = useState("active");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");

  const params = new URLSearchParams({ status, type });
  if (q.trim()) params.set("q", q.trim());
  const url = useDeferredValue(`/api/admin/telegram/channels?${params}`);
  const { data, loading, error, reload: load } = useApi<{ channels: ChannelRow[]; summary: { active: number; channels: number; legacyGroups: number; partnersWithPrimary: number; mismatched: number; lastSentAt: string | null } }>(url);
  const rows = data?.channels ?? [];
  const summary = data?.summary ?? null;

  const [assigning, setAssigning] = useState("");
  const assign = async (c: ChannelRow, partnerId: string) => {
    setAssigning(c._id);
    try {
      await api(`/api/admin/messaging/channels/${c._id}`, { method: "PATCH", body: { partnerId } });
      showToast("Channel updated", "success");
      await load();
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setAssigning("");
    }
  };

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
            {c.ownBot && <Badge variant="silver">Own bot</Badge>}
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
      render: (c) =>
        partners && c.managed && c.active ? (
          <NativeSelect aria-label={`Partner of ${c.title}`} className="min-w-40" value={c.partnerId} disabled={assigning === c._id} onChange={(e) => void assign(c, e.target.value)}>
            <option value="">No partner</option>
            {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        ) : (
          <div>
            <p className="font-medium text-ink-black">{c.partner}</p>
            <p className="text-xs text-warm-gray">
              {c.partnerSlug ? `/${c.partnerSlug}` : ""}
              {c.partnerSlug && !c.partnerActive ? " · inactive" : ""}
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
        emptyMessage="No channels yet. Partners connect theirs from the partner portal."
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
