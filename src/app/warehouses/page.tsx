// Daftar gudang dengan ringkasan stok.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar gudang.
export default function WarehousesPage() {
  const data = readStore();
  const rows = data.warehouses.map((warehouse) => ({
    id: warehouse.id, href: "/warehouses/" + warehouse.id,
    cells: [warehouse.name, warehouse.code, warehouse.kind ?? "Stage", warehouse.description, data.stockBalances.filter((b) => b.warehouseId === warehouse.id).reduce((sum, b) => sum + b.quantity, 0) + " qty"]
  }));
  return (
    <div>
      <PageHeader title="Warehouses" />
      <p className="mb-4 text-sm text-slate-500">Lokasi stok per tahap rantai: Gudang Bahan, Gudang Row Body, Gudang Finishing, Gudang Produk Final, dan lokasi Di Subkon per vendor.</p>
      <ListTable headers={["Warehouse Name", "Code", "Kind", "Description", "Total Qty"]} rows={rows} />
      <div className="mt-6">
        <EntityForm action="createWarehouse" redirectTo="/warehouses" submitLabel="Add Warehouse" fields={[
          { name: "name", label: "Warehouse Name", kind: "text", required: true },
          { name: "code", label: "Code", kind: "text", required: true },
          { name: "description", label: "Description", kind: "text" }
        ]} />
      </div>
    </div>
  );
}
