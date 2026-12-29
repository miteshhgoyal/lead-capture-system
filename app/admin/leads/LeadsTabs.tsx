"use client";

import { PageHeader, Tabs } from "@/components/admin/AdminPrimitives";
import { useFilters } from "@/components/hub/kit";
import { LeadsList } from "./LeadsList";
import { Webhooks } from "./Webhooks";

/** The leads themselves, and the webhooks that bring in leads from partners' own forms. */
export function LeadsTabs() {
  const { set, tab } = useFilters();
  const webhooks = tab === "webhooks";
  return (
    <div className="space-y-5">
      <PageHeader title="Leads" />
      <Tabs value={webhooks ? "webhooks" : "leads"} onChange={(t) => set({ tab: t === "leads" ? "" : t })} items={[{ value: "leads", label: "All leads" }, { value: "webhooks", label: "Webhooks" }]} />
      {webhooks ? <Webhooks /> : <LeadsList />}
    </div>
  );
}
