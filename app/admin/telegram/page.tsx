import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin-auth";
import { BroadcastsClient } from "./BroadcastsClient";

export const metadata: Metadata = { title: "AI broadcasts" };
export const dynamic = "force-dynamic";

/** Shared by admins and traders. Traders send and follow broadcasts; the bot and disconnecting channels stay with the admin. */
export default async function AiBroadcastsPage() {
  const admin = await requireStaff().catch(() => null);
  if (!admin) redirect("/admin/login");
  if (admin.role === "subadmin") redirect("/admin/overview");
  return <BroadcastsClient trader={admin.role === "trader"} />;
}
