// Daftar bill of materials.
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { bomLocked } from "@/services/multiBom";
import { readStore } from "@/services/store";

// Halaman daftar BOM.
export default async function BomPage() {
  const data = await readStore();
  const rows = data.billOfMaterials.map((bom) => ({
    id: bom.id, href: "/bill-of-materials/" + bom.id,
    cells: [bom.name, data.products.find((p) => p.id === bom.productId)?.name ?? "-", bom.version, bom.isDefault ? "Default" : "-", bom.isPhantom ? "Phantom" : "-", bomLocked(data, bom.id) ? "Terkunci" : "Bisa diedit", <StatusBadge key="s" value={bom.status} />, bom.createdAt]
  }));
  return (
    <div>
      <PageHeader title="Bill of Materials" actionHref="/bill-of-materials/create" actionLabel="New BOM" />
      <ListTable headers={["BOM Name", "Product", "Version", "Default", "Phantom", "Kunci", "Status", "Created At"]} rows={rows} />
    </div>
  );
}
