import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadsTabs } from "./LeadsTabs";

export const metadata: Metadata = { title: "Leads" };

export default function LeadsPage() {
  return (
    <Suspense>
      <LeadsTabs />
    </Suspense>
  );
}
