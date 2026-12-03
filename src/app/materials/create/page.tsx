// Form buat material baru.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman buat material.
export default async function CreateMaterialPage() {
  const data = await readStore();
  return (
    <div>
      <PageHeader title="New Material" />
      <EntityForm action="createMaterial" redirectTo="/materials" submitLabel="Save Material" fields={[
        { name: "name", label: "Material Name", kind: "text", required: true },
        { name: "code", label: "Material Code", kind: "text", required: true },
        { name: "unit", label: "Unit", kind: "text", required: true },
        { name: "vendorId", label: "Vendor", kind: "select", options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
        { name: "price", label: "Price (IDR)", kind: "number", required: true },
        { name: "lowStockThreshold", label: "Low Stock Threshold", kind: "number" },
        { name: "description", label: "Material Description", kind: "textarea" }
      ]} />
    </div>
  );
}
