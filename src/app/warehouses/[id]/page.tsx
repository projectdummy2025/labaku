// Detail gudang: saldo stok, mutasi, transfer, kartu stok, dan stok opname.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { TransferActions } from "@/components/TransferActions";
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";
import { availableStock, reservedQuantity, stockCard } from "@/services/warehouse";
import type { StoreData } from "@/types/models";

// Nama item dari tipe dan id.
function itemName(data: StoreData, itemType: string, itemId: string): string {
  if (itemType === "Material") return data.materials.find((m) => m.id === itemId)?.name ?? itemId;
  return data.products.find((p) => p.id === itemId)?.name ?? itemId;
}

// Halaman detail satu gudang.
export default async function WarehouseDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const warehouse = data.warehouses.find((item) => item.id === id);
  if (!warehouse) return <p>Gudang tidak ditemukan.</p>;
  const balances = data.stockBalances.filter((item) => item.warehouseId === id);
  const mutations = data.stockMutations.filter((item) => item.fromWarehouseId === id || item.toWarehouseId === id);
  const opnames = data.stockOpnames.filter((item) => item.warehouseId === id);
  const transfers = (data.transferOrders ?? []).filter((item) => item.fromWarehouseId === id || item.toWarehouseId === id);
  const reservations = (data.stockReservations ?? []).filter((item) => item.warehouseId === id);
  const cardItems = [...new Map(balances.map((balance) => [balance.itemType + ":" + balance.itemId, balance])).values()];
  const itemOptions = [
    ...data.materials.map((m) => ({ value: "Material:" + m.id, label: "Material - " + m.name })),
    ...data.products.map((p) => ({ value: "Product:" + p.id, label: "Product - " + p.name }))
  ];
  const tabs = [
    { key: "stock", label: "Stock", content: (
      <ListTable headers={["Item Type", "Item", "Bin", "Physical", "Reserved", "Available"]} rows={balances.map((balance) => ({ id: balance.id, cells: [balance.itemType, itemName(data, balance.itemType, balance.itemId), balance.binCode ?? "-", balance.quantity, reservedQuantity(data, id, balance.itemType, balance.itemId, balance.binCode ?? ""), availableStock(data, id, balance.itemType, balance.itemId, balance.binCode ?? "")] }))} />
    )},
    { key: "transfers", label: "Transfers", content: (
      <div>
        <ListTable headers={["Transfer No", "From", "To", "Item", "Shipped", "Received", "Difference", "Status", "Action"]} rows={transfers.map((transfer) => ({ id: transfer.id, cells: [transfer.number, data.warehouses.find((w) => w.id === transfer.fromWarehouseId)?.name ?? "-", data.warehouses.find((w) => w.id === transfer.toWarehouseId)?.name ?? "-", itemName(data, transfer.itemType, transfer.itemId), transfer.shippedQuantity, transfer.receivedQuantity, transfer.differenceQuantity, transfer.status, <TransferActions key="a" transferId={transfer.id} status={transfer.status} shippedQuantity={transfer.shippedQuantity} />] }))} />
        <div className="mt-4">
          <EntityForm action="createTransfer" redirectTo={"/warehouses/" + id + "?tab=transfers"} submitLabel="Buat Transfer" fields={[
            { name: "fromWarehouseId", label: "Gudang Asal", kind: "select", required: true, defaultValue: id, options: data.warehouses.map((w) => ({ value: w.id, label: w.name })) },
            { name: "toWarehouseId", label: "Gudang Tujuan", kind: "select", required: true, options: data.warehouses.map((w) => ({ value: w.id, label: w.name })) },
            { name: "itemKey", label: "Item", kind: "select", required: true, options: itemOptions },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "binCode", label: "Bin Asal (opsional)", kind: "text" },
            { name: "toBinCode", label: "Bin Tujuan (opsional)", kind: "text" },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
        </div>
      </div>
    )},
    { key: "reservations", label: "Reservations", content: (
      <div>
        <ListTable headers={["Item", "Bin", "Quantity", "Work Order", "Material Request", "Status", "Action"]} rows={reservations.map((reservation) => ({ id: reservation.id, cells: [itemName(data, reservation.itemType, reservation.itemId), reservation.binCode ?? "-", reservation.quantity, data.workOrders.find((w) => w.id === reservation.workOrderId)?.number ?? "-", data.materialRequests.find((m) => m.id === reservation.materialRequestId)?.number ?? "-", reservation.status, reservation.status === "Reserved" ? <ActionButton key="a" action="releaseReservation" payload={{ reservationId: reservation.id }} label="Lepas" tone="plain" /> : "-"] }))} />
        <div className="mt-4">
          <EntityForm action="reserveStock" redirectTo={"/warehouses/" + id + "?tab=reservations"} submitLabel="Buat Reservasi" fields={[
            { name: "warehouseId", label: "Warehouse ID", kind: "text", defaultValue: id },
            { name: "itemKey", label: "Item", kind: "select", required: true, options: itemOptions },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "binCode", label: "Bin (opsional)", kind: "text" },
            { name: "workOrderId", label: "Work Order (opsional)", kind: "select", options: data.workOrders.map((w) => ({ value: w.id, label: w.number })) },
            { name: "materialRequestId", label: "Material Request (opsional)", kind: "select", options: data.materialRequests.map((m) => ({ value: m.id, label: m.number })) }
          ]} />
          <p className="mt-2 text-xs text-slate-500">Reservasi mengurangi stok tersedia yang dipakai perhitungan kebutuhan bersih (netRequirements), stok fisik tidak berubah.</p>
        </div>
      </div>
    )},
    { key: "stockcard", label: "Stock Card", content: (
      <div>
        {cardItems.map((balance) => (
          <div key={balance.id} className="mb-6">
            <h3 className="mb-2 text-sm font-semibold">{itemName(data, balance.itemType, balance.itemId)}</h3>
            <ListTable headers={["Date", "Document", "Kind", "Notes", "In", "Out", "Balance"]} rows={stockCard(data, id, balance.itemType, balance.itemId).map((row, index) => ({ id: balance.id + index, cells: [row.date, row.number, row.kind, row.notes, row.inQuantity, row.outQuantity, row.balance] }))} />
          </div>
        ))}
      </div>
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
