// Detail material: batch stok, transaksi, dan adjust stock.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";
import { materialSummary } from "@/services/materialUpload";

// Halaman detail satu material.
export default async function MaterialDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const material = data.materials.find((item) => item.id === id);
  if (!material) return <p>Material tidak ditemukan.</p>;
  const batches = data.stockBatches.filter((item) => item.materialId === id);
  const summary = materialSummary(data, id);
  const transactions = data.stockTransactions.filter((item) => item.materialId === id);
  const tabs = [
    { key: "overview", label: "Overview", content: (
      <Section title="Material Info">
        <InfoRow label="Material Name" value={material.name} />
        <InfoRow label="Material Code" value={material.code} />
        <InfoRow label="Unit" value={material.unit} />
        <InfoRow label="On-Hand Stock" value={summary.onHand + " " + material.unit} />
        <InfoRow label="Average Cost" value={formatRupiah(summary.averageCost)} />
        <InfoRow label="Current Stock Value" value={formatRupiah(summary.stockValue)} />
        <InfoRow label="Total Batches" value={summary.totalBatches} />
        <InfoRow label="Price" value={formatRupiah(material.price)} />
        <InfoRow label="ABC Class" value={material.abcClass} />
        <InfoRow label="Status" value={<StatusBadge value={material.status} />} />
      </Section>
    )},
    { key: "batches", label: "Stock Batches", content: (
      <ListTable headers={["Batch No", "Batch Type", "Source PO", "Received Date", "Quantity", "Remaining Qty", "Cost per Unit", "Status"]} rows={batches.map((batch) => ({ id: batch.id, cells: [batch.batchNo || batch.id, batch.batchType, batch.sourcePo, batch.receivedDate, batch.quantity, batch.remainingQty, formatRupiah(batch.costPerUnit), batch.status] }))} />
    )},
    { key: "transactions", label: "Stock Transactions", content: (
      <ListTable headers={["Date", "Type", "Quantity", "Reference", "Balance After", "Notes"]} rows={transactions.map((trx) => ({ id: trx.id, cells: [trx.date, trx.type, trx.quantity, trx.reference, trx.balanceAfter, trx.notes] }))} />
    )},
    { key: "adjust", label: "Adjust Stock", content: (
      <EntityForm action="adjustStock" redirectTo={"/materials/" + id} submitLabel="Adjust Stock" fields={[
        { name: "materialId", label: "Material ID", kind: "text", defaultValue: id },
        { name: "delta", label: "Quantity Change (+/-)", kind: "number", required: true },
        { name: "notes", label: "Notes", kind: "text" }
      ]} />
    )}
  ];
  return (
    <div>
      <PageHeader title={material.name} />
      <div className="mb-4"><ActionButton action="deleteEntity" payload={{ collection: "materials", id }} label="Delete" tone="danger" /></div>
      <Tabs tabs={tabs} activeKey={tab ?? "overview"} basePath={"/materials/" + id} />
    </div>
  );
}
