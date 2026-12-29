import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/admin-auth";
import { AnalyticsClient } from "./AnalyticsClient";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const admin = await requireStaff().catch(() => null);
  if (!admin) redirect("/admin/login");
  return (
    <Suspense>
      <AnalyticsClient role={admin.role === "trader" ? "trader" : admin.role === "subadmin" ? "subadmin" : "admin"} />
    </Suspense>
  );
}
