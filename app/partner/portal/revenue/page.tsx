import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPartnerSession } from "@/lib/partner-auth";
import { PartnerRevenueView } from "@/components/revenue/PartnerRevenueView";

export const metadata: Metadata = { title: "My Revenue" };
export const dynamic = "force-dynamic";

/** Partner: their own revenue by product and by customer. Phone and email are masked on the server. */
export default async function PartnerRevenuePage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const partner = await getPartnerSession();
  const view = partner ? await PartnerRevenueView({ partnerId: String(partner._id), mask: true, admin: false, page: (await searchParams).page }) : null;
  if (!view) redirect("/partner/login");
  return view;
}
