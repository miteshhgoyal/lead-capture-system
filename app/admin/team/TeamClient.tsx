"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, ErrorState, Field, Input, PageHeader, Skeleton } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { TeamTree, TreeTotalsRow } from "@/components/admin/TeamTree";
import type { AdminTree } from "@/lib/admin-tree";

export function TeamClient({ name }: { name: string }) {
  const { showToast } = useToast();
  const [tree, setTree] = useState<AdminTree | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [savingPw, setSavingPw] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/admin/team", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not load your tree");
      setTree(data.tree);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your tree");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changePassword = async () => {
    if (pw.next.length < 8) return showToast("New password must be at least 8 characters.", "error");
    setSavingPw(true);
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pw.current, newPassword: pw.next }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not change password");
      showToast("Password changed", "success");
      setPw({ current: "", next: "" });
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not change password", "error");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My" highlight="Tree" description={`${name}: you, the sub-admins below you, and the leads and revenue your partners bring in.`} />
      {error ? (
        <ErrorState title="Could not load your tree" message={error} onRetry={() => void load()} />
      ) : !tree ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : (
        <>
          <TreeTotalsRow totals={tree.totals} revenueAvailable={tree.revenueAvailable} />
          <TeamTree tree={tree} defaultOpen />
        </>
      )}

      <Card className="max-w-md space-y-4">
        <h2 className="text-sm font-semibold text-ink-black">Change password</h2>
        <Field label="Current password" required>
          <Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
        </Field>
        <Field label="New password" required hint="At least 8 characters">
          <Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
        </Field>
        <Button onClick={() => void changePassword()} loading={savingPw}>Update password</Button>
      </Card>
    </div>
  );
}
