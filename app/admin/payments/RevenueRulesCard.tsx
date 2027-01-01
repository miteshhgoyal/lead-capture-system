"use client";

import { useState } from "react";
import { Button, Card, CardHeader, DatePickerTrigger, ErrorState, Skeleton, Switch } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { useApi } from "@/lib/use-api";

interface Rules {
  useDateWindow: boolean;
  startDate: string | null;
  endDate: string | null;
  afterLeadOnly: boolean;
}

/** Global rules for which payments count as partner revenue (applies everywhere: partners table, portal, payments). */
export function RevenueRulesCard({ onSaved }: { onSaved?: () => void }) {
  const { showToast } = useToast();
  const { data, error, reload, mutate } = useApi<{ rules: Rules; summary: string }>("/api/admin/revenue-rules");
  // Unsaved edits sit on top of the saved rules.
  const [draft, setDraft] = useState<Partial<Rules> | null>(null);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const r: Rules = { useDateWindow: false, startDate: null, endDate: null, afterLeadOnly: false, ...data?.rules, ...draft };
  const summary = data?.summary ?? "";
  const dirty = draft !== null;

  const set = (p: Partial<Rules>) => {
    setDraft((o) => ({ ...o, ...p }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/revenue-rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(r),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      mutate((old) => ({ ...old, rules: d.rules, summary: d.summary }));
      setDraft(null);
      showToast("Revenue rules saved – all revenue numbers recalculated", "success");
      onSaved?.();
    } catch (e) {
      showToast((e as Error).message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  // Never show switches that look off while the real rules are unknown.
  if (error && !data) return <ErrorState title="Could not load the revenue rules" message={error} onRetry={() => void reload()} />;
  if (!data) return <Skeleton className="h-20 rounded-xl" />;

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Revenue rules"
        description={open ? `Applies to every revenue number: partners table, partner portal, revenue pages and this list. ${summary}` : summary}
        action={
          <div className="flex items-center gap-2">
            {(open || dirty) && (
              <Button size="sm" onClick={save} loading={saving} disabled={!dirty}>
                Save rules
              </Button>
            )}
            <Button size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? "Close" : "Change"}
            </Button>
          </div>
        }
      />

      <div hidden={!open} className={open ? "grid gap-4 md:grid-cols-2" : undefined}>
        <div className="rounded-[10px] border border-stone-border bg-stone-canvas p-4">
          <Switch
            label="Only count payments paid between dates"
            checked={r.useDateWindow}
            onChange={(v: boolean) => set({ useDateWindow: v })}
          />
          <div className={`mt-3 flex flex-wrap items-center gap-2 ${r.useDateWindow ? "" : "pointer-events-none opacity-40"}`}>
            <span className="text-xs text-warm-gray">Start</span>
            <DatePickerTrigger
              label="Start date"
              value={r.startDate ?? ""}
              onChange={(e) => set({ startDate: e.target.value || null })}
            />
            <span className="text-xs text-warm-gray">End</span>
            <DatePickerTrigger
              label="End date"
              value={r.endDate ?? ""}
              onChange={(e) => set({ endDate: e.target.value || null })}
            />
          </div>
          <p className="mt-2.5 text-xs text-ash-gray">
            Leave a date empty for no limit (e.g. start set + end empty = from start date onwards forever). Dates are IST, by payment date.
          </p>
        </div>

        <div className="rounded-[10px] border border-stone-border bg-stone-canvas p-4">
          <Switch
            label="Auto: only payments after the lead came from the partner"
            checked={r.afterLeadOnly}
            onChange={(v: boolean) => set({ afterLeadOnly: v })}
          />
          <p className="mt-2.5 text-xs text-ash-gray">
            A payment counts only if it was made on/after the date the person first came into our pool through that partner. Payments made before that are ignored.
          </p>
        </div>
      </div>
    </Card>
  );
}
