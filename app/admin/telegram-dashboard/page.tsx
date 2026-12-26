import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/admin-auth";
import { TelegramDashboard } from "./TelegramDashboard";

export const metadata: Metadata = { title: "Telegram dashboard" };
export const dynamic = "force-dynamic";

/** Audience and views of the broadcast channels, for admins and traders. */
export default async function TelegramDashboardPage() {
  const admin = await requireStaff().catch(() => null);
  if (!admin) redirect("/admin/login");
  if (admin.role === "subadmin") redirect("/admin/overview");
  return (
    <Suspense>
      <TelegramDashboard trader={admin.role === "trader"} />
    </Suspense>
  );
}
