// Daftar gudang dengan ringkasan stok.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar gudang.
export default async function WarehousesPage() {
  const data = await readStore();
  const warehouseOptions = data.warehouses.map((w) => ({ value: w.id, label: w.name }));
  const itemOptions = [
    ...data.materials.map((m) => ({ value: "Material:" + m.id, label: "Material - " + m.name })),
    ...data.products.map((p) => ({ value: "Product:" + p.id, label: "Product - " + p.name }))
  ];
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
        <Section title="Buat Transfer Antar Gudang">
          <p className="mb-3 text-sm text-slate-500">Transfer dibuat berstatus Draft. Kirim, terima, dan batalkan dari tab Transfers di detail gudang.</p>
          <EntityForm action="createTransfer" redirectTo="/warehouses" submitLabel="Buat Transfer" fields={[
            { name: "fromWarehouseId", label: "Gudang Asal", kind: "select", required: true, options: warehouseOptions },
            { name: "toWarehouseId", label: "Gudang Tujuan", kind: "select", required: true, options: warehouseOptions },
            { name: "itemKey", label: "Item", kind: "select", required: true, options: itemOptions },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "binCode", label: "Bin Asal (opsional)", kind: "text" },
            { name: "toBinCode", label: "Bin Tujuan (opsional)", kind: "text" },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
        </Section>
      </div>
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
