import { Breadcrumb, PageHeader } from "@/components/admin/AdminPrimitives";
import { AutomationForm } from "@/autodm/ui/AutomationForm";

export default function NewAutomationPage() {
  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "AutoDM", href: "/autodm" }, { label: "Automations", href: "/autodm/automations" }, { label: "New" }]} />
      <PageHeader title="New automation" description="Replies only go to people who interact first: no cold or bulk messages." />
      <AutomationForm />
    </div>
  );
}
