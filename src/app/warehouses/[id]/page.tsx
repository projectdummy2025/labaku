// Detail gudang: saldo stok, mutasi, dan stok opname.
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Nama item dari tipe dan id.
function itemName(data: ReturnType<typeof readStore>, itemType: string, itemId: string): string {
  if (itemType === "Material") return data.materials.find((m) => m.id === itemId)?.name ?? itemId;
  return data.products.find((p) => p.id === itemId)?.name ?? itemId;
}

// Halaman detail satu gudang.
export default async function WarehouseDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = readStore();
  const warehouse = data.warehouses.find((item) => item.id === id);
  if (!warehouse) return <p>Gudang tidak ditemukan.</p>;
  const balances = data.stockBalances.filter((item) => item.warehouseId === id);
  const mutations = data.stockMutations.filter((item) => item.fromWarehouseId === id || item.toWarehouseId === id);
  const opnames = data.stockOpnames.filter((item) => item.warehouseId === id);
  const itemOptions = [
    ...data.materials.map((m) => ({ value: "Material:" + m.id, label: "Material - " + m.name })),
    ...data.products.map((p) => ({ value: "Product:" + p.id, label: "Product - " + p.name }))
  ];
  const tabs = [
    { key: "stock", label: "Stock", content: (
      <ListTable headers={["Item Type", "Item", "Quantity"]} rows={balances.map((balance) => ({ id: balance.id, cells: [balance.itemType, itemName(data, balance.itemType, balance.itemId), balance.quantity] }))} />
    )},
    { key: "mutations", label: "Mutations", content: (
      <div>
        <ListTable headers={["Mutation No", "From", "To", "Item", "Qty", "Source Document", "Date"]} rows={mutations.map((mutation) => ({ id: mutation.id, cells: [mutation.number, data.warehouses.find((w) => w.id === mutation.fromWarehouseId)?.name ?? "-", data.warehouses.find((w) => w.id === mutation.toWarehouseId)?.name ?? "-", itemName(data, mutation.itemType, mutation.itemId), mutation.quantity, mutation.sourceDocument ?? "-", mutation.date] }))} />
        <div className="mt-4">
          <EntityForm action="mutateStock" redirectTo={"/warehouses/" + id + "?tab=mutations"} submitLabel="Create Mutation" fields={[
            { name: "fromWarehouseId", label: "From Warehouse ID", kind: "text", defaultValue: id },
            { name: "toWarehouseId", label: "To Warehouse", kind: "select", required: true, options: data.warehouses.map((w) => ({ value: w.id, label: w.name })) },
            { name: "itemType", label: "Item Type", kind: "select", options: [{ value: "Material", label: "Material" }, { value: "Product", label: "Product" }] },
            { name: "itemId", label: "Item ID", kind: "text", required: true },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
          <p className="mt-2 text-xs text-slate-500">Pilihan item: {itemOptions.map((option) => option.label).join(", ")}</p>
        </div>
      </div>
    )},
    { key: "opname", label: "Stock Opname", content: (
      <div>
        <ListTable headers={["Opname No", "Date", "Item", "System Qty", "Counted Qty", "Difference"]} rows={opnames.flatMap((opname) => opname.lines.map((line, index) => ({ id: opname.id + index, cells: [opname.number, opname.date, itemName(data, line.itemType, line.itemId), line.systemQuantity, line.countedQuantity, line.difference] })))} />
        <div className="mt-4">
          <EntityForm action="runOpname" redirectTo={"/warehouses/" + id + "?tab=opname"} submitLabel="Run Opname" fields={[
            { name: "warehouseId", label: "Warehouse ID", kind: "text", defaultValue: id },
            { name: "itemType", label: "Item Type", kind: "select", options: [{ value: "Material", label: "Material" }, { value: "Product", label: "Product" }] },
            { name: "itemId", label: "Item ID", kind: "text", required: true },
            { name: "countedQuantity", label: "Counted Quantity", kind: "number", required: true },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
        </div>
      </div>
    )}
  ];
  return (
    <div>
      <PageHeader title={warehouse.name} />
      <Tabs tabs={tabs} activeKey={tab ?? "stock"} basePath={"/warehouses/" + id} />
    </div>
  );
}
