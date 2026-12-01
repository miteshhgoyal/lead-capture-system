import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { PartnerRevenueView } from "@/components/revenue/PartnerRevenueView";

export const metadata: Metadata = { title: "Partner Revenue" };
export const dynamic = "force-dynamic";

/** Admin: full revenue breakdown for a partner, contact details NOT masked. */
export default async function AdminPartnerRevenuePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  if (!isValidObjectId(id)) notFound();
  const view = await PartnerRevenueView({ partnerId: id, mask: false, admin: true });
  if (!view) notFound();
  return view;
}
