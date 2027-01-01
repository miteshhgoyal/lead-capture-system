import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { PartnerRevenueView } from "@/components/revenue/PartnerRevenueView";
import { Breadcrumb } from "@/components/admin/AdminPrimitives";
import { requireAdmin } from "@/lib/admin-auth";
import { canAccessPartner } from "@/lib/admin-scope";

export const metadata: Metadata = { title: "Partner Revenue" };
export const dynamic = "force-dynamic";

/** Admin: full revenue breakdown for a partner, contact details NOT masked. */
export default async function AdminPartnerRevenuePage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string | string[] }> }) {
  const { id } = await props.params;
  if (!isValidObjectId(id)) notFound();
  const admin = await requireAdmin().catch(() => null);
  if (!admin || !(await canAccessPartner(admin, id))) notFound();
  // Sub-admins see their partners' revenue with lead contact details masked.
  const sub = admin.role === "subadmin";
  const view = await PartnerRevenueView({ partnerId: id, mask: sub, admin: true, page: (await props.searchParams).page });
  if (!view) notFound();
  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Partners", href: "/admin/partners" },
          { label: "Revenue Breakdown" },
        ]}
      />
      {view}
    </div>
  );
}
