"use client";

import { PageHeader, Tabs } from "@/components/admin/AdminPrimitives";
import { useFilters } from "@/components/hub/kit";
import { LeadsSummary } from "./LeadsSummary";
import { OverviewClient } from "./overview/OverviewClient";

export function DashboardClient() {
  const { set, tab } = useFilters();
  const growth = tab === "growth";
  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" />
      <Tabs value={growth ? "growth" : "leads"} onChange={(t) => set({ tab: t === "leads" ? "" : t })} items={[{ value: "leads", label: "Leads" }, { value: "growth", label: "Growth and Telegram" }]} />
      {growth ? <OverviewClient embedded /> : <LeadsSummary />}
    </div>
  );
}
