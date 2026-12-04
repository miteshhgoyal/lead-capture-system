"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Pencil, Play, Plus, Trash2, Workflow } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  type BadgeVariant,
} from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { api } from "./api";

interface Auto {
  id: string;
  name: string;
  status: string;
  triggerType: string;
  keywordList: string[];
  matchType: string;
  mediaPermalink: string | null;
  stats: { triggered: number; sent: number; failed: number; skipped: number };
  pausedReason: string | null;
  account: { username: string; platform: string } | null;
}

export const TRIGGER_LABEL: Record<string, string> = {
  comment: "Comment on a post/reel",
  story_reply: "Story reply",
  story_mention: "Story mention",
  dm_keyword: "DM keyword",
  dm_default: "Default DM reply",
};
const VARIANT: Record<string, BadgeVariant> = { active: "up", paused: "mute", draft: "accent", error: "down" };

export function AutomationsList() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Auto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const r = await api<{ automations: Auto[] }>("automations");
    if (!r.ok) {
      setError(r.data.error ?? "Could not load automations");
      return;
    }
    setItems(r.data.automations ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (a: Auto, action: "activate" | "pause") => {
    const r = await api(`automations/${a.id}/${action}`, { method: "POST" });
    showToast(
      r.ok ? (action === "activate" ? "Automation is live" : "Automation paused") : r.data.error ?? "Failed",
      r.ok ? "success" : "error"
    );
    void load();
  };

  const remove = async (a: Auto) => {
    if (!window.confirm(`Delete "${a.name}"? This cannot be undone.`)) return;
    const r = await api(`automations/${a.id}`, { method: "DELETE" });
    showToast(r.ok ? "Deleted" : r.data.error ?? "Failed", r.ok ? "success" : "error");
    void load();
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!items) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Link href="/autodm/automations/new">
          <Button icon={<Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />}>
            New automation
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No automations yet"
          description="Create one to reply automatically when someone comments, replies to your story, or messages you."
          icon={<Workflow className="size-5" strokeWidth={1.5} aria-hidden="true" />}
          action={
            <Link href="/autodm/automations/new">
              <Button size="sm" icon={<Plus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}>
                Create automation
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="portal-canvas-dots rounded-[10px] border border-stone-border bg-stone-canvas p-4 sm:p-5">
          <div className="space-y-3.5">
            {items.map((a) => (
              <Card key={a.id} className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-medium text-ink-black">{a.name}</span>
                  <Badge variant={VARIANT[a.status] ?? "mute"} dot>
                    {a.status}
                  </Badge>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-edge/30 bg-blue-wash/60 px-2.5 py-0.5 text-xs font-normal text-ink-black">
                    {TRIGGER_LABEL[a.triggerType]}
                    <ArrowRight className="size-3 text-blue-edge" strokeWidth={1.5} aria-hidden="true" />
                    DM Reply
                  </span>
                  {a.account && <span className="text-xs text-mute">@{a.account.username}</span>}

                  <div className="ml-auto flex items-center gap-2">
                    {a.status === "active" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => act(a, "pause")}
                        icon={<Pause className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                      >
                        Pause
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="soft"
                        onClick={() => act(a, "activate")}
                        icon={<Play className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                      >
                        Activate
                      </Button>
                    )}
                    <Link href={`/autodm/automations/${a.id}/edit`}>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Pencil className="size-3.5" strokeWidth={1.5} aria-hidden="true" />}
                      >
                        Edit
                      </Button>
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete ${a.name}`}
                      onClick={() => remove(a)}
                      className="inline-flex size-9 items-center justify-center rounded-lg text-mute transition hover:bg-down-bg hover:text-down"
                    >
                      <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 text-xs text-mute">
                  <div className="flex flex-wrap gap-2">
                    {a.keywordList.length > 0 && (
                      <span>
                        Keywords: <span className="font-medium text-ink">{a.keywordList.join(", ")}</span> ({a.matchType})
                      </span>
                    )}
                    {a.pausedReason && a.status === "paused" && (
                      <span className="text-warn">Paused: {a.pausedReason.replace(/_/g, " ")}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-medium tabular-nums">
                    <span>Triggered: <strong className="text-ink">{a.stats.triggered}</strong></span>
                    <span>Sent: <strong className="text-up">{a.stats.sent}</strong></span>
                    <span>Failed: <strong className="text-down">{a.stats.failed}</strong></span>
                    <span>Skipped: <strong className="text-mute">{a.stats.skipped}</strong></span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
