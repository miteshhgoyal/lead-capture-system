import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: { default: "Admin Console", template: "%s | Free Course Link Admin" },
};

async function AdminAuthGuard({ children }: { children: ReactNode }) {
  const h = await headers();
  const pathname = h.get("x-pathname") || "";

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  let admin: Awaited<ReturnType<typeof requireStaff>>;
  try {
    admin = await requireStaff();
  } catch {
    redirect("/admin/login");
  }

  return (
    <AdminShell role={admin.role} name={admin.name || admin.email}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="portal-theme min-h-screen bg-bg text-ink">
      <Suspense fallback={<div className="min-h-screen bg-bg" />}>
        <AdminAuthGuard>{children}</AdminAuthGuard>
      </Suspense>
    </div>
  );
}
