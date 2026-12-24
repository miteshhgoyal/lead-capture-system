"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Lock, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, Drawer, ErrorState, Field, Input, NativeSelect, PageHeader, Skeleton, Switch } from "@/components/admin/AdminPrimitives";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ResetPasswordModal } from "@/components/admin/ResetPasswordModal";
import { useToast } from "@/components/admin/Toast";
import { TeamTree, TreeTotalsRow } from "@/components/admin/TeamTree";
import type { AdminTree, TreeNode } from "@/lib/admin-tree";

type Role = "subadmin" | "trader";
interface Trader { adminId: string; name: string; email: string; phone: string; isActive: boolean; lastLoginAt: string | null }
/** What the reset and delete dialogs need, for both kinds of account. */
type Account = { role: Role; adminId?: string; name: string; email?: string };
const LABEL: Record<Role, string> = { subadmin: "sub-admin", trader: "trader" };

type FormState = { role: Role; id: string | null; name: string; email: string; phone: string; isActive: boolean; password: string; parentId: string };
const EMPTY: FormState = { role: "subadmin", id: null, name: "", email: "", phone: "", isActive: true, password: "", parentId: "" };

export function UsersClient() {
  const { showToast } = useToast();
  const [tree, setTree] = useState<AdminTree | null>(null);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetTarget, setResetTarget] = useState<Account | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not load users");
      setTree(data.tree);
      setTraders(data.traders);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form) return;
    if (!form.id && form.password.length < 8) return showToast("Password must be at least 8 characters.", "error");
    setSaving(true);
    try {
      const body: Record<string, unknown> = { name: form.name, email: form.email, phone: form.phone, parentId: form.parentId || null };
      if (!form.id) body.role = form.role;
      if (form.id) body.isActive = form.isActive;
      if (form.password) body.password = form.password;
      const res = await fetch(form.id ? `/api/admin/users/${form.id}` : "/api/admin/users", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not save");
      showToast(form.id ? "User updated" : "User created. Share the email and password with them.", "success");
      setForm(null);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not save", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget?.adminId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.adminId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not delete");
      showToast(`${deleteTarget.role === "trader" ? "Trader" : "Sub-admin"} deleted.`, "success");
      setDeleteTarget(null);
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not delete", "error");
    } finally {
      setDeleting(false);
    }
  };

  // There is one admin; only sub-admin rows have controls. A sub-admin with partners can never be deleted.
  const actions = (n: TreeNode) => {
    if (n.kind !== "subadmin" || !n.adminId) return null;
    const locked = n.totals.partners > 0;
    return (
      <>
        <button
          type="button"
          onClick={() => setForm({ role: "subadmin", id: n.adminId!, name: n.name, email: n.email ?? "", phone: n.phone ?? "", isActive: n.isActive !== false, password: "", parentId: n.parentId ?? "" })}
          className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
          aria-label={`Edit ${n.name}`}
          title="Edit"
        >
          <Pencil className="size-4" strokeWidth={1.35} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setResetTarget({ role: "subadmin", adminId: n.adminId, name: n.name, email: n.email })}
          className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-stone-canvas hover:text-ink-black"
          aria-label={`Reset password for ${n.name}`}
          title="Reset password"
        >
          <KeyRound className="size-4" strokeWidth={1.35} aria-hidden="true" />
        </button>
        {locked ? (
          <span
            className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-full text-faint"
            title={`Has ${n.totals.partners} partner${n.totals.partners === 1 ? "" : "s"}: can't be deleted. Deactivate instead.`}
            aria-label={`${n.name} has partners and can't be deleted`}
          >
            <Lock className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setDeleteTarget({ role: "subadmin", adminId: n.adminId, name: n.name, email: n.email })}
            className="inline-flex size-8 items-center justify-center rounded-full text-warm-gray transition hover:bg-down-bg hover:text-down"
            aria-label={`Delete ${n.name}`}
            title="Delete"
          >
            <Trash2 className="size-4" strokeWidth={1.35} aria-hidden="true" />
          </button>
        )}
      </>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sub-admins"
        highlight="and traders"
        description="One admin, many sub-admins. Each sub-admin adds and manages their own partners. Traders only push AI broadcasts. See who created which partner and the leads and revenue each sub-admin's partners bring in. Anyone can still sign up as a partner on the home page."
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void load()} icon={<RefreshCw className="size-4" strokeWidth={1.5} aria-hidden="true" />}>
            Refresh
          </Button>
          <Button onClick={() => setForm({ ...EMPTY })} icon={<Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />}>
            Add sub-admin
          </Button>
          <Button variant="secondary" onClick={() => setForm({ ...EMPTY, role: "trader" })} icon={<Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />}>
            Add trader
          </Button>
        </div>
      </PageHeader>

      {loading && !tree ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState title="Could not load users" message={error} onRetry={() => void load()} />
      ) : tree ? (
        <>
          <TreeTotalsRow totals={tree.totals} revenueAvailable={tree.revenueAvailable} />
          {!tree.revenueAvailable && <p className="text-xs text-warm-gray">Revenue needs the Sales CRM connection (SALES_DB_URI), so it shows as —.</p>}
          <TeamTree tree={tree} actions={actions} />
          <Card>
            <CardHeader title="Traders" description="They sign in at /admin/login and only see AI broadcasts, where they push messages, photos and videos to every partner's channel." />
            {traders.length === 0 ? (
              <p className="text-sm text-warm-gray">No traders yet.</p>
            ) : (
              <ul className="divide-y divide-stone-border">
                {traders.map((t) => (
                  <li key={t.adminId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-medium text-ink-black">
                        <span className="truncate">{t.name}</span>
                        <Badge variant={t.isActive ? "up" : "mute"}>{t.isActive ? "Active" : "Inactive"}</Badge>
                      </p>
                      <p className="truncate text-xs text-warm-gray">
                        {t.email} · {t.lastLoginAt ? `last sign-in ${new Date(t.lastLoginAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : "never signed in"}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setForm({ ...EMPTY, role: "trader", id: t.adminId, name: t.name, email: t.email, phone: t.phone, isActive: t.isActive })}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => setResetTarget({ ...t, role: "trader" })}>Reset password</Button>
                      <Button size="sm" variant="ghost" className="text-down hover:bg-down-bg" onClick={() => setDeleteTarget({ ...t, role: "trader" })}>Delete</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}

      <Drawer
        isOpen={form !== null}
        title={`${form?.id ? "Edit" : "Add"} ${LABEL[form?.role ?? "subadmin"]}`}
        description={form?.id ? "Changes apply right away. A deactivated user is signed out within 30 seconds." : form?.role === "trader" ? "They sign in at /admin/login and only get the AI broadcasts area." : "They sign in at /admin/login and only see themselves and the partners and sub-admins below them."}
        onClose={() => setForm(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button>
            <Button onClick={() => void save()} loading={saving}>{form?.id ? "Save changes" : `Create ${LABEL[form?.role ?? "subadmin"]}`}</Button>
          </div>
        }
      >
        {form && (
          <div className="space-y-4">
            <Field label="Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} />
            </Field>
            <Field label="Email (login)" required>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={30} />
            </Field>
            {form.role === "subadmin" && (
            <Field label="Reports to" hint="They are visible to this sub-admin">
              <NativeSelect aria-label="Reports to" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
                <option value="">Admin (top level)</option>
                {(tree?.nodes ?? [])
                  .filter((n) => n.kind === "subadmin" && n.adminId && n.adminId !== form.id)
                  .map((n) => (
                    <option key={n.adminId} value={n.adminId}>
                      {n.name}
                    </option>
                  ))}
              </NativeSelect>
            </Field>
            )}
            <Field label={form.id ? "New password" : "Password"} required={!form.id} hint={form.id ? "Leave empty to keep the current password" : "At least 8 characters"}>
              <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
            </Field>
            {form.id && (
              <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Active" description="Inactive users can't sign in." />
            )}
          </div>
        )}
      </Drawer>

      <ResetPasswordModal
        isOpen={resetTarget !== null}
        who={resetTarget?.name ?? ""}
        loginLabel="Email"
        initialLoginId={resetTarget?.email ?? ""}
        loginUrl={`${typeof window !== "undefined" ? window.location.origin : ""}/admin/login`}
        onClose={() => setResetTarget(null)}
        onSubmit={async ({ password }) => {
          if (!resetTarget?.adminId) return "No account selected";
          const res = await fetch(`/api/admin/users/${resetTarget.adminId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
          if (!res.ok || !data.ok) return data.error || `Could not reset the password (${res.status}).`;
          return null;
        }}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title={`Delete ${deleteTarget?.name ?? "account"}?`}
        message={deleteTarget?.role === "trader" ? "Their login is removed permanently. Broadcasts they sent stay in the history." : "This sub-admin has no partners. Their login is removed permanently."}
        confirmLabel={`Delete ${LABEL[deleteTarget?.role ?? "subadmin"]}`}
        variant="danger"
        loading={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
