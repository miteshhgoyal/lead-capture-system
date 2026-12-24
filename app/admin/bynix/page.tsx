import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { BynixClient } from "./BynixClient";

export const metadata: Metadata = { title: "Bynix links" };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await requireAdmin().catch(() => null))) redirect("/admin/login");
  return (
    <Suspense>
      <BynixClient />
    </Suspense>
  );
}
