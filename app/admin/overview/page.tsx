import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { OverviewClient } from "./OverviewClient";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

/** The sub-admin's dashboard. Admins have the same numbers as a tab of theirs. */
export default async function Page() {
  const admin = await requireAdmin().catch(() => null);
  if (!admin) redirect("/admin/login");
  if (admin.role !== "subadmin") redirect("/admin?tab=growth");
  return (
    <Suspense>
      <OverviewClient />
    </Suspense>
  );
}
