import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/admin-auth";
import { MessagesClient } from "./MessagesClient";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

/** Shared by admins, sub-admins and traders; each sees the parts that are theirs. */
export default async function Page() {
  const admin = await requireStaff().catch(() => null);
  if (!admin) redirect("/admin/login");
  return (
    <Suspense>
      <MessagesClient role={admin.role === "trader" ? "trader" : admin.role === "subadmin" ? "subadmin" : "admin"} />
    </Suspense>
  );
}
