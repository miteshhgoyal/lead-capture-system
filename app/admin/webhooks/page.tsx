"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Field, Input, PageHeader } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Copy, Plus, RefreshCw, Trash2 } from "lucide-react";

interface Hook {
  _id: string;
  tag: string;
  secret: string;
  isActive: boolean;
  partnerId: string | null;
  partnerName: string | null;
  lastLeadAt: string | null;
  createdAt: string;
  total: number;
  last7: number;
  last30: number;
  joined: number;
}
interface P { _id: string; name: string; slug: string }

const selectCls =
  "h-11 w-full rounded-xl border border-hairline-strong bg-bg px-3.5 text-cell text-ink outline-none focus-visible:border-accent";

export default function WebhooksPage() {
  const { showToast } = useToast();
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [partners, setPartners] = useState<P[]>([]);
  const [loading, setLoading] = useState(true);
  const [tag, setTag] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [origin, setOrigin] = useState("");
  const [pending, setPending] = useState<{ hook: Hook; action: "delete" | "rotate" | "disable" } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/webhooks", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) { setHooks(d.webhooks); setPartners(d.partners); }
    } catch {
      showToast("Failed to load webhooks", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { setOrigin(window.location.origin); load(); }, [load]);

  const urlOf = (h: Hook) => `${origin}/api/webhooks/leads/${h._id}`;
  const copy = (text: string, what = "Copied") => { navigator.clipboard.writeText(text); showToast(what, "success"); };

  const shareText = (h: Hook) => `Lead Webhook – ${h.tag}

Send every new lead to us with an HTTP POST request.

Webhook URL:
${urlOf(h)}

Secret (keep private):
${h.secret}

How to send:
- Method: POST
- Header: x-webhook-secret: ${h.secret}
  (or Authorization: Bearer <secret>, or a "secret" field in the body)
- Body: JSON (Content-Type: application/json) or form data

Fields:
- name (required)  – also accepts full_name, or first_name + last_name
- phone (required) – also accepts mobile, phone_number, whatsapp
- country_code     – optional, default +91 (e.g. "+91")
- email, age, profession, capital, country, notes – optional
- utm_source, utm_medium, utm_campaign, utm_term, utm_content – optional

Example:
curl -X POST "${urlOf(h)}" \\
  -H "Content-Type: application/json" \\
  -H "x-webhook-secret: ${h.secret}" \\
  -d '{"name":"Amit Kumar","phone":"9876543210","country_code":"+91","email":"amit@example.com"}'

Responses:
- 200 {"ok":true,"duplicate":false,"leadId":"..."} – lead saved
- 200 {"ok":true,"duplicate":true,...} – this phone is already a lead
- 400 missing/invalid name or phone
- 401 wrong secret
- 404 webhook disabled or not found
- 429 too many requests (max 120 per minute)`;

  const create = async () => {
    if (!tag.trim()) return showToast("Enter a name / tag", "error");
    setSaving(true);
    try {
      const r = await fetch("/api/admin/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag: tag.trim(), partnerId: partnerId || null }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setTag(""); setPartnerId("");
      showToast("Webhook created", "success");
      load();
    } catch (e) {
      showToast((e as Error).message || "Failed to create", "error");
    } finally {
      setSaving(false);
    }
  };

  const patch = async (id: string, body: object, msg: string) => {
    const r = await fetch(`/api/admin/webhooks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (d.ok) { showToast(msg, "success"); load(); } else showToast(d.error || "Failed", "error");
  };

  const remove = async (h: Hook) => {
    const r = await fetch(`/api/admin/webhooks/${h._id}`, { method: "DELETE" });
    if ((await r.json()).ok) { showToast("Deleted", "success"); load(); } else showToast("Failed to delete", "error");
  };

  const runPending = async () => {
    if (!pending) return;
    setBusy(true);
    const { hook, action } = pending;
    try {
      if (action === "delete") await remove(hook);
      else if (action === "rotate") await patch(hook._id, { rotateSecret: true }, "New secret generated – send the partner the updated info");
      else await patch(hook._id, { isActive: false }, "Disabled");
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const confirmCopy = {
    delete: { title: "Delete this webhook permanently?", label: "Delete webhook", body: "The partner's integration will start failing immediately (404) and every lead they send will be LOST. This cannot be undone – a new webhook gets a different URL. Leads already received stay." },
    rotate: { title: "Generate a new secret?", label: "Generate new secret", body: "The current secret stops working immediately. Until the partner updates their setup, every lead they send will be rejected (401) and LOST. Only do this if the secret leaked, and send them the new info right away." },
    disable: { title: "Disable this webhook?", label: "Disable webhook", body: "The partner's leads will be rejected (404) and LOST until you enable it again. Their URL and secret stay the same." },
  } as const;

  const totals = hooks.reduce((a, h) => ({ total: a.total + h.total, last7: a.last7 + h.last7 }), { total: 0, last7: 0 });

  return (
    <div>
      <PageHeader title="Lead Webhooks" description="Give a partner a URL + secret to send leads from their own form. Every lead is tagged with the name you set." />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Mark leads under (name / tag)" required>
            <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Rahul Singh" maxLength={100} />
          </Field>
          <Field label="Link to partner" hint="optional">
            <select className={selectCls} value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
              <option value="">— None —</option>
              {partners.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.slug})</option>)}
            </select>
          </Field>
          <Button onClick={create} loading={saving} icon={<Plus className="size-4" />}>Create webhook</Button>
        </div>
      </Card>

      <p className="mb-4 text-meta text-mute">{hooks.length} webhooks · {totals.total} leads total · {totals.last7} in last 7 days</p>

      {loading ? (
        <p className="text-mute">Loading…</p>
      ) : hooks.length === 0 ? (
        <Card><p className="text-mute">No webhooks yet.</p></Card>
      ) : (
        <div className="space-y-4">
          {hooks.map((h) => (
            <Card key={h._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-body font-semibold text-ink">{h.tag}</h3>
                    <Badge variant={h.isActive ? "up" : "mute"}>{h.isActive ? "Active" : "Disabled"}</Badge>
                  </div>
                  <p className="mt-1 text-meta text-mute">
                    {h.partnerName ? `Partner: ${h.partnerName}` : "No partner linked"} · Last lead: {h.lastLeadAt ? new Date(h.lastLeadAt).toLocaleString() : "never"}
                  </p>
                </div>
                <div className="flex gap-4 text-center">
                  {[["Total", h.total], ["7 days", h.last7], ["30 days", h.last30], ["Joined", h.joined]].map(([l, v]) => (
                    <div key={l as string}><div className="text-body font-semibold text-ink">{v}</div><div className="text-[11px] text-faint">{l}</div></div>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex gap-2">
                  <Input readOnly value={urlOf(h)} className="font-mono text-meta" />
                  <Button variant="secondary" size="sm" className="h-11" onClick={() => copy(urlOf(h), "URL copied")} icon={<Copy className="size-4" />}>URL</Button>
                </div>
                <div className="flex gap-2">
                  <Input readOnly type={shown[h._id] ? "text" : "password"} value={h.secret} className="font-mono text-meta" />
                  <Button variant="ghost" size="sm" className="h-11" onClick={() => setShown((s) => ({ ...s, [h._id]: !s[h._id] }))}>{shown[h._id] ? "Hide" : "Show"}</Button>
                  <Button variant="secondary" size="sm" className="h-11" onClick={() => copy(h.secret, "Secret copied")} icon={<Copy className="size-4" />}>Secret</Button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => copy(shareText(h), "Full setup info copied – paste it to the partner")} icon={<Copy className="size-4" />}>Copy full info to share</Button>
                <Button size="sm" variant="secondary" onClick={() => {
                  const t = window.prompt("Mark leads under (name / tag)", h.tag);
                  if (t && t.trim()) patch(h._id, { tag: t.trim() }, "Name updated");
                }}>Rename</Button>
                <Button size="sm" variant="secondary" onClick={() => (h.isActive ? setPending({ hook: h, action: "disable" }) : patch(h._id, { isActive: true }, "Enabled"))}>{h.isActive ? "Disable" : "Enable"}</Button>
                <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" />} onClick={() => setPending({ hook: h, action: "rotate" })}>New secret</Button>
                <Button size="sm" variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setPending({ hook: h, action: "delete" })}>Delete</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <ConfirmDialog
        isOpen={!!pending}
        title={pending ? confirmCopy[pending.action].title : ""}
        description={pending ? confirmCopy[pending.action].body : ""}
        confirmLabel={pending ? confirmCopy[pending.action].label : "Confirm"}
        typeToConfirm={pending?.hook.tag}
        variant="danger"
        loading={busy}
        onConfirm={runPending}
        onCancel={() => setPending(null)}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
