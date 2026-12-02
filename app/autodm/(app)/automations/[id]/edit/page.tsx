import { Breadcrumb, PageHeader } from "@/components/admin/AdminPrimitives";
import { AutomationForm } from "@/autodm/ui/AutomationForm";

export default async function EditAutomationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "AutoDM", href: "/autodm" }, { label: "Automations", href: "/autodm/automations" }, { label: "Edit" }]} />
      <PageHeader title="Edit automation" />
      <AutomationForm automationId={id} />
    </div>
  );
}
