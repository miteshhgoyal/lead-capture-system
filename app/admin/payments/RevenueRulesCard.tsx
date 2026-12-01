"use client";

import { useEffect, useState } from "react";
import { Button, Card, Switch } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";

interface Rules { useDateWindow: boolean; startDate: string | null; endDate: string | null; afterLeadOnly: boolean }
const dateCls = "rounded-lg border border-hairline bg-bg px-2 py-1.5 text-xs text-ink";

/** Global rules for which payments count as partner revenue (applies everywhere: partners table, portal, payments). */
export function RevenueRulesCard({ onSaved }: { onSaved?: () => void }) {
  const { showToast } = useToast();
  const [r, setR] = useState<Rules>({ useDateWindow: false, startDate: null, endDate: null, afterLeadOnly: false });
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    fetch("/api/admin/revenue-rules", { cache: "no-store" }).then((x) => x.json()).then((d) => {
      if (d.ok) { setR(d.rules); setSummary(d.summary); }
    }).catch(() => {});
  }, []);

  const set = (p: Partial<Rules>) => { setR((o) => ({ ...o, ...p })); setDirty(true); };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/revenue-rules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      setR(d.rules); setSummary(d.summary); setDirty(false);
      showToast("Revenue rules saved – all revenue numbers recalculated", "success");
      onSaved?.();
    } catch (e) {
      showToast((e as Error).message || "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-cell font-semibold text-ink">Revenue rules</h3>
          <p className="text-[11px] text-mute">Applies to every revenue number: partners table, partner portal, revenue pages and this list. {summary}</p>
        </div>
        <Button size="sm" onClick={save} loading={saving} disabled={!dirty}>Save rules</Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-hairline p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Only count payments paid between dates</span>
            <Switch checked={r.useDateWindow} onChange={(v: boolean) => set({ useDateWindow: v })} />
          </div>
          <div className={`mt-2 flex flex-wrap items-center gap-2 ${r.useDateWindow ? "" : "pointer-events-none opacity-40"}`}>
            <span className="text-[11px] text-mute">Start</span>
            <input type="date" className={dateCls} value={r.startDate ?? ""} onChange={(e) => set({ startDate: e.target.value || null })} />
            <span className="text-[11px] text-mute">End</span>
            <input type="date" className={dateCls} value={r.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value || null })} />
          </div>
          <p className="mt-1 text-[11px] text-faint">Leave a date empty for no limit (e.g. start set + end empty = from start date onwards forever). Dates are IST, by payment date.</p>
        </div>
        <div className="rounded-xl border border-hairline p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Auto: only payments after the lead came from the partner</span>
            <Switch checked={r.afterLeadOnly} onChange={(v: boolean) => set({ afterLeadOnly: v })} />
          </div>
          <p className="mt-1 text-[11px] text-faint">A payment counts only if it was made on/after the date the person first came into our pool through that partner. Payments made before that are ignored.</p>
        </div>
      </div>
    </Card>
  );
}
