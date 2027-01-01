"use client";

import { useState } from "react";
import { Button, Card, ErrorState, Field, Input, PageHeader, Skeleton } from "@/components/admin/AdminPrimitives";
import { useToast } from "@/components/admin/Toast";
import { TeamTree, TreeTotalsRow } from "@/components/admin/TeamTree";
import { useApi } from "@/lib/use-api";
import type { AdminTree } from "@/lib/admin-tree";

export function TeamClient({ name }: { name: string }) {
  const { showToast } = useToast();
  const { data, error, reload } = useApi<{ tree: AdminTree }>("/api/admin/team");
  const tree = data?.tree;
  const [pw, setPw] = useState({ current: "", next: "" });
  const [savingPw, setSavingPw] = useState(false);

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
      <PageHeader title="My tree" description={`${name}, your sub-admins and your partners.`} />
      {error ? (
        <ErrorState title="Could not load your tree" message={error} onRetry={() => void reload()} />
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
