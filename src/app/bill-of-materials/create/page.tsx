// Form buat BOM baru dengan baris material dinamis.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman buat BOM.
export default async function CreateBomPage() {
  const data = await readStore();
  return (
    <div>
      <PageHeader title="New Bill of Materials" />
      <EntityForm action="createBom" redirectTo="/bill-of-materials" submitLabel="Save BOM" lineLabel="Materials" fields={[
        { name: "name", label: "BOM Name", kind: "text", required: true },
        { name: "productId", label: "Product", kind: "select", required: true, options: data.products.map((p) => ({ value: p.id, label: p.name })) },
        { name: "version", label: "Version", kind: "text", defaultValue: "1.0" },
        { name: "routingId", label: "Routing", kind: "select", options: data.routings.map((r) => ({ value: r.id, label: r.name })) }
      ]} lineFields={[
        { name: "materialId", label: "Material", kind: "select", options: data.materials.map((m) => ({ value: m.id, label: m.name })) },
        { name: "componentProductId", label: "Komponen Setengah Jadi", kind: "select", options: data.products.filter((p) => p.productLevel === "Row Body" || p.productLevel === "Finishing").map((p) => ({ value: p.id, label: p.name })) },
        { name: "quantity", label: "Quantity", kind: "number", required: true },
        { name: "unit", label: "Unit", kind: "text" },
        { name: "wastePercent", label: "Waste %", kind: "number" }
      ]} />
    </div>
  );
}
