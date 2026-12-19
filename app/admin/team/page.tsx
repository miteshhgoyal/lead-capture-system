import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { TeamClient } from "./TeamClient";

export const metadata: Metadata = { title: "My Tree" };
export const dynamic = "force-dynamic";

/** Sub-admin home for their own numbers. Full admins use the Users page instead. */
export default async function TeamPage() {
  const admin = await requireAdmin().catch(() => null);
  if (!admin) redirect("/admin/login");
  if (admin.role !== "subadmin") redirect("/admin/users");
  return <TeamClient name={admin.name || admin.email} />;
}
