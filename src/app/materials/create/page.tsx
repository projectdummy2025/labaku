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
        { name: "code", label: "SKU (kosong = otomatis)", kind: "text" },
        { name: "abcClass", label: "ABC Classification", kind: "select", options: [{ value: "A", label: "A - High Value" }, { value: "B", label: "B - Medium Value" }, { value: "C", label: "C - Low Value" }] },
        { name: "categoryId", label: "Category", kind: "select", options: data.materialCategories.map((c) => ({ value: c.id, label: c.name })) },
        { name: "materialType", label: "Material Type", kind: "select", options: [{ value: "raw", label: "Raw Material" }, { value: "semi_finished", label: "Semi-Finished Material" }, { value: "finished", label: "Finished Material" }] },
        { name: "unit", label: "Unit", kind: "text", required: true },
        { name: "vendorId", label: "Vendor", kind: "select", options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
        { name: "price", label: "Price (IDR)", kind: "number", required: true },
        { name: "lowStockThreshold", label: "Low Stock Threshold", kind: "number" },
        { name: "description", label: "Material Description", kind: "textarea" }
      ]} />
    </div>
  );
}
