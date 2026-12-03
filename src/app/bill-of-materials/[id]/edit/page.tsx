// Form edit BOM: phantom, Do Not Explode per baris, dan scrap/by-product.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { bomLocked } from "@/services/multiBom";
import { readStore } from "@/services/store";

// Halaman edit satu BOM.
export default async function EditBomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const bom = data.billOfMaterials.find((item) => item.id === id);
  if (!bom) return <p>BOM tidak ditemukan.</p>;
  if (bomLocked(data, bom.id)) {
    return (
      <div>
        <PageHeader title={"Edit " + bom.name} />
        <p className="text-sm text-slate-500">BOM ini terkunci karena produknya sudah dipakai Work Order. Buat versi baru dari halaman detail BOM untuk mengubah isinya.</p>
      </div>
    );
  }
  const initialLines = bom.lines.map((line) => ({
    materialId: line.materialId,
    componentProductId: line.componentProductId ?? "",
    quantity: String(line.quantity),
    unit: line.unit,
    wastePercent: String(line.wastePercent),
    doNotExplode: line.doNotExplode ? "true" : "false"
  }));
  const initialScrap = (bom.scrapLines ?? []).map((line) => ({
    materialId: line.materialId,
    quantity: String(line.quantity),
    recoveryRatePercent: String(line.recoveryRatePercent)
  }));
  return (
    <div>
      <PageHeader title={"Edit " + bom.name} />
      <EntityForm action="updateBom" redirectTo={"/bill-of-materials/" + id} submitLabel="Simpan BOM" lineLabel="Materials" secondLineLabel="Scrap / By-Product" fields={[
        { name: "bomId", label: "BOM ID", kind: "text", defaultValue: bom.id },
        { name: "isPhantom", label: "Phantom BOM (tidak distok, selalu dipecah)", kind: "checkbox", defaultValue: bom.isPhantom ? "true" : "false" }
      ]} lineFields={[
        { name: "materialId", label: "Material", kind: "select", options: data.materials.map((m) => ({ value: m.id, label: m.name })) },
        { name: "componentProductId", label: "Komponen Setengah Jadi", kind: "select", options: data.products.filter((p) => p.productLevel === "Row Body" || p.productLevel === "Finishing").map((p) => ({ value: p.id, label: p.name })) },
        { name: "quantity", label: "Quantity", kind: "number", required: true },
        { name: "unit", label: "Unit", kind: "text" },
        { name: "wastePercent", label: "Waste %", kind: "number" },
        { name: "doNotExplode", label: "Do Not Explode (keluarkan utuh dari stok)", kind: "checkbox" }
      ]} initialLines={initialLines} secondLineFields={[
        { name: "materialId", label: "Material Scrap", kind: "select", options: data.materials.map((m) => ({ value: m.id, label: m.name })) },
        { name: "quantity", label: "Quantity", kind: "number" },
        { name: "recoveryRatePercent", label: "Recovery Rate %", kind: "number" }
      ]} initialSecondLines={initialScrap} />
    </div>
  );
}
