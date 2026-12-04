import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { LeadsClient } from "./LeadsClient";

export const metadata: Metadata = { title: "My Leads" };

export default function PartnerLeadsPage() {
  return (
    <div>
      <PageHeader title="My" highlight="Leads" description="Everyone who signed up through your link. Email and phone are masked." />
      <LeadsClient />
    </div>
  );
}
