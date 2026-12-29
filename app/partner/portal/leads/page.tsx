import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/AdminPrimitives";
import { LeadsClient } from "./LeadsClient";

export const metadata: Metadata = { title: "My Leads" };

export default function PartnerLeadsPage() {
  return (
    <div>
      <PageHeader title="My leads" description="People who filled your form. Contacts are partly hidden." />
      <LeadsClient />
    </div>
  );
}
