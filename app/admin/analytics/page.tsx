import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { AnalyticsClient } from "./AnalyticsClient";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await requireAdmin().catch(() => null))) redirect("/admin/login");
  return (
    <Suspense>
      <AnalyticsClient />
    </Suspense>
  );
}
