// Daftar materials dengan stok dan harga.
import Link from "next/link";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman daftar material.
export default async function MaterialsPage() {
  const data = await readStore();
  const rows = data.materials.map((material) => ({
    id: material.id,
    href: "/materials/" + material.id,
    cells: [material.name, material.code, material.unit, material.stockQty, data.vendors.find((v) => v.id === material.vendorId)?.name ?? "-", formatRupiah(material.price), material.abcClass, <StatusBadge key="s" value={material.status} />]
  }));
  return (
    <div>
      <PageHeader title="Materials" actionHref="/materials/create" actionLabel="New Material" />
      <div className="mb-3 flex gap-2 text-sm">
        <Link href="/materials/bulk-upload" className="rounded border bg-white px-3 py-1.5">Bulk Upload</Link>
        <Link href="/materials/stock-opname" className="rounded border bg-white px-3 py-1.5">Stock Opname</Link>
      </div>
      <ListTable headers={["Material Name", "Material Code", "Unit", "Stock Qty", "Vendor", "Price (IDR)", "ABC Class", "Status"]} rows={rows} />
    </div>
  );
}
