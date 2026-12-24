"use client";

import { Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, Field, Input, Modal, NativeSelect, PageHeader, Tabs } from "@/components/admin/AdminPrimitives";
import type { Column } from "@/components/admin/DataTable";
import { useToast } from "@/components/admin/Toast";
import { api, FilterBar, ServerTable, Shell, useFilters, useOptions, Val } from "@/components/hub/kit";
import { useFetch } from "@/lib/use-async";

interface Row {
  id: string; name: string; isSelf: boolean; ownUrl: string; overrideUrl: string; effectiveUrl: string; from: "own" | "override" | "parent" | "admin" | "none"; fromName: string;
  clicks: number; uniqueClicks: number; signups: number;
}
interface LinkRow { id: string; url: string; kind: string; partner: string; channel: string; clicks: number; uniqueClicks: number; joins: number | null; signups: number | null }
const FROM = { own: "Own link", override: "Set by admin", parent: "From the sub-admin above", admin: "From admin", none: "No link" };

export function BynixClient() {
  const { data: options } = useOptions();
  const { filters, set, query, tab } = useFilters();
  const { showToast } = useToast();
  const [version, setVersion] = useState(0);
  const [edit, setEdit] = useState<{ row: Row; override: boolean; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [partner, setPartner] = useState("");
  const info = useFetch(() => api<{ self: Row | null; domains: string[] }>("/api/admin/bynix?pageSize=10"), [version]);
  const all = options?.viewer.all;
  const self = info.data?.self;

  const save = async (id: string, url: string, override: boolean) => {
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/bynix", { method: "PUT", body: { id, url, override } });
      showToast(url ? "Bynix link saved" : "Link reset", "success");
      setEdit(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
      if (!url) showToast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const makeLinks = async () => {
    setBusy(true);
    try {
      const r = await api<{ problems: string[] }>("/api/admin/tracking", { body: { partnerId: partner } });
      showToast(r.problems.length ? r.problems.join(" ") : "Tracking links are ready", r.problems.length ? "info" : "success");
      setVersion((v) => v + 1);
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const copy = (t: string) => void navigator.clipboard.writeText(t).then(() => showToast("Link copied", "success"), () => showToast("Could not copy the link", "error"));

  const columns: Column<Row>[] = [
    { key: "name", header: "Name", sortable: true, render: (r) => <span className="font-medium">{r.name}{r.isSelf ? " (you)" : ""}</span> },
    { key: "from", header: "Link in use", sortable: true, render: (r) => <div className="max-w-72"><Badge variant={r.from === "none" ? "warn" : r.from === "own" ? "up" : "mute"}>{FROM[r.from]}</Badge><p className="mt-1 truncate text-xs text-warm-gray" title={r.effectiveUrl}>{r.effectiveUrl || "Add a link so users can open an account"}</p></div> },
    { key: "clicks", header: "Clicks", sortable: true, numeric: true, render: (r) => <Val v={r.clicks} /> },
    { key: "signups", header: "Sign-ups", sortable: true, numeric: true, render: (r) => <Val v={r.signups} /> },
    ...(all ? [{ key: "actions", header: "", sortable: false, render: (r: Row) => r.id === "admin" ? <Link className="text-sm font-medium text-blue-signal hover:underline" href="/admin/settings">Settings</Link> : (
      <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => { setError(""); setEdit({ row: r, override: false, url: r.ownUrl }); }}>Edit link</Button><Button size="sm" variant="ghost" onClick={() => { setError(""); setEdit({ row: r, override: true, url: r.overrideUrl }); }}>Override</Button></div>
    ) }] : []),
  ];
  const linkColumns: Column<LinkRow>[] = [
    { key: "partner", header: "Partner", sortable: true, render: (r) => <div><p className="font-medium">{r.partner || "No partner"}</p><p className="text-xs text-warm-gray">{r.channel || "All channels"}</p></div> },
    { key: "kind", header: "Type", sortable: true },
    { key: "url", header: "Link", sortable: false, render: (r) => <span className="flex items-center gap-1"><span className="max-w-52 truncate text-xs">{r.url}</span><Button size="sm" variant="ghost" iconOnly aria-label="Copy link" icon={<Copy className="size-4" />} onClick={() => copy(r.url)} /></span> },
    { key: "clicks", header: "Clicks", sortable: true, numeric: true, render: (r) => <span title={`${r.uniqueClicks} different visitors`}>{r.clicks}</span> },
    { key: "joins", header: "Joins", sortable: true, numeric: true, render: (r) => (r.joins === null ? "-" : r.joins) },
    { key: "signups", header: "Registrations", sortable: true, numeric: true, render: (r) => (r.signups === null ? "-" : r.signups) },
  ];

  return (
    <Shell>
      <PageHeader title="Bynix links" description="Account-opening links, clicks and sign-ups." />
      {self && (
        <Card>
          <CardHeader title="Your Bynix link" description="Everyone below you sees this link when we ask them to open an account." />
          <p className="break-all text-sm">{self.effectiveUrl || "No link yet."}</p>
          <p className="mt-1 text-xs text-warm-gray">{FROM[self.from]}{self.from === "override" ? ". Your own link is used again when the admin removes it." : ""}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => { setError(""); setEdit({ row: self, override: false, url: self.ownUrl }); }}>{self.ownUrl ? "Edit link" : "Add your link"}</Button>
            {self.ownUrl && <Button variant="secondary" loading={busy} onClick={() => save(self.id, "", false)}>Reset</Button>}
          </div>
        </Card>
      )}
      <Tabs value={tab === "tracking" ? "tracking" : "links"} onChange={(t) => set({ tab: t === "links" ? "" : t })} items={[{ value: "links", label: "Account links" }, { value: "tracking", label: "Tracking links" }]} />
      <FilterBar options={options} filters={filters} set={set} show={tab === "tracking" ? ["subadmin", "source", "partner", "channel"] : []} />
      {tab === "tracking" ? (
        <>
          <Card>
            <CardHeader title="Create tracking links" description="Makes a page, Bynix, bot and channel invite link for each channel of one partner. Existing links are kept." />
            <div className="flex flex-col gap-2 sm:flex-row">
              <NativeSelect aria-label="Partner" className="sm:w-72" value={partner} onChange={(e) => setPartner(e.target.value)}>
                <option value="">Choose a partner</option>
                {options?.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </NativeSelect>
              <Button disabled={!partner} loading={busy} onClick={makeLinks}>Create links</Button>
            </div>
          </Card>
          <ServerTable<LinkRow> url="/api/admin/tracking" query={query} columns={linkColumns} defaultSort="clicks" empty="No tracking links yet. Create them for a partner above." version={version} searchPlaceholder="Search partner or channel" />
        </>
      ) : (
        <>
          <ServerTable<Row> url="/api/admin/bynix" query={query} columns={columns} defaultSort="clicks" empty="No sub-admins yet." version={version} searchPlaceholder="Search name or link" />
          <p className="text-xs text-warm-gray">Sign-ups are counted when a user confirms their account.</p>
        </>
      )}
      <Modal isOpen={!!edit} title={edit?.override ? `Override link for ${edit.row.name}` : "Bynix link"} description={edit?.override ? "Replaces their own link until you remove it." : "Paste the account-opening link from Bynix."} onClose={() => setEdit(null)}
        footer={<>{edit?.override && edit.row.overrideUrl && <Button variant="secondary" loading={busy} onClick={() => save(edit.row.id, "", true)}>Remove override</Button>}{edit && !edit.override && !edit.row.isSelf && edit.row.ownUrl && <Button variant="secondary" loading={busy} onClick={() => save(edit.row.id, "", false)}>Reset</Button>}<Button loading={busy} disabled={!edit?.url.trim()} onClick={() => edit && save(edit.row.id, edit.url, edit.override)}>Save</Button></>}>
        <Field label="Link" error={error || undefined} hint={info.data?.domains.length ? `Allowed: ${info.data.domains.join(", ")}` : "The admin has to add the main Bynix link in Settings first."}>
          <Input type="url" inputMode="url" placeholder="https://" value={edit?.url ?? ""} onChange={(e) => edit && setEdit({ ...edit, url: e.target.value })} />
        </Field>
      </Modal>
    </Shell>
  );
}
