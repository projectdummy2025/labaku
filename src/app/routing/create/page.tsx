// Form buat routing baru dengan operasi dinamis.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman buat routing.
export default async function CreateRoutingPage() {
  const data = await readStore();
  const centerOptions = (data.workCenters ?? []).map((center) => ({ value: center.name, label: center.name }));
  return (
    <div>
      <PageHeader title="New Routing" />
      <EntityForm action="createRouting" redirectTo="/routing" submitLabel="Save Routing" lineLabel="Operations" fields={[
        { name: "name", label: "Routing Name", kind: "text", required: true },
        { name: "description", label: "Description", kind: "textarea" }
      ]} lineFields={[
        { name: "name", label: "Operation Name", kind: "text", required: true },
        { name: "workCenter", label: "Work Center", kind: "select", options: centerOptions },
        { name: "setupMinutes", label: "Setup Time (minutes)", kind: "number" },
        { name: "runMinutes", label: "Run Time (minutes)", kind: "number" }
      ]} />
    </div>
  );
}
