// Detail work order: overview, operations, materials, costing, logs, aksi status.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu work order.
export default async function WorkOrderDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const wo = data.workOrders.find((item) => item.id === id);
  if (!wo) return <p>Work order tidak ditemukan.</p>;
  const tabs = [
    { key: "overview", label: "Overview", content: (
      <Section title="Work Order Info">
        <InfoRow label="Work Order No." value={wo.number} />
        <InfoRow label="Order Number" value={data.orders.find((o) => o.id === wo.orderId)?.number ?? "-"} />
        <InfoRow label="Product" value={data.products.find((p) => p.id === wo.productId)?.name ?? "-"} />
        <InfoRow label="Qty" value={wo.quantity} />
        <InfoRow label="Priority" value={wo.priority} />
        <InfoRow label="Planned Date" value={wo.plannedDate} />
        <InfoRow label="Status" value={<StatusBadge value={wo.status} />} />
      </Section>
    )},
    { key: "operations", label: "Operations", content: (
      <ListTable headers={["Operation", "Work Center", "Status", "Start", "End"]} rows={wo.operations.map((op, index) => ({ id: String(index), cells: [op.name, op.workCenter, <StatusBadge key="s" value={op.status} />, op.startedAt || "-", op.endedAt || "-"] }))} />
    )},
    { key: "materials", label: "Materials", content: (
      <ListTable headers={["Material", "Required Qty", "Issued Qty", "Status"]} rows={wo.materials.map((need, index) => ({ id: String(index), cells: [data.materials.find((m) => m.id === need.materialId)?.name ?? need.materialId, need.requiredQty, need.issuedQty, need.status] }))} />
    )},
    { key: "costing", label: "Costing", content: (
      <Section title="Costing">
        <InfoRow label="Material Cost" value={formatRupiah(wo.costing.materialCost)} />
        <InfoRow label="Labor Cost" value={formatRupiah(wo.costing.laborCost)} />
        <InfoRow label="Subcontract Cost" value={formatRupiah(wo.costing.subcontractCost ?? 0)} />
        <InfoRow label="Overhead" value={formatRupiah(wo.costing.overheadCost)} />
        <InfoRow label="Total Cost" value={formatRupiah(wo.costing.totalCost)} />
        <InfoRow label="HPP per Unit" value={formatRupiah(wo.costing.costPerUnit ?? (wo.quantity > 0 ? wo.costing.totalCost / wo.quantity : 0))} />
        <InfoRow label="Costing Status" value={wo.costing.status} />
      </Section>
    )},
    { key: "subkon", label: "Subkon & Reject", content: (
      <div>
        <Section title="Subcontract">
          <InfoRow label="Vendor" value={wo.subcontract ? (data.vendors.find((v) => v.id === wo.subcontract?.vendorId)?.name ?? "-") : "-"} />
          <InfoRow label="Operation" value={wo.subcontract?.operationName ?? "-"} />
          <InfoRow label="Sent / Returned" value={(wo.subcontract?.sentQuantity ?? 0) + " / " + (wo.subcontract?.returnedQuantity ?? 0)} />
          <InfoRow label="Service Cost per Unit" value={formatRupiah(wo.subcontract?.serviceCostPerUnit ?? 0)} />
          <InfoRow label="Status" value={wo.subcontract?.status ?? "-"} />
          <InfoRow label="Production Mode" value={wo.productionMode ?? "MTO"} />
          <InfoRow label="HPP per Unit (actual)" value={wo.quantity > 0 ? formatRupiah(wo.costing.totalCost / wo.quantity) : "-"} />
        </Section>
        <EntityForm action="assignSubcontract" redirectTo={"/work-orders/" + id + "?tab=subkon"} submitLabel="Assign Subcontract" fields={[
          { name: "workOrderId", label: "Work Order ID", kind: "text", defaultValue: id },
          { name: "vendorId", label: "Vendor Subkon", kind: "select", required: true, options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
          { name: "operationName", label: "Operation Name", kind: "text", required: true },
          { name: "sentQuantity", label: "Sent Quantity", kind: "number", required: true },
          { name: "serviceCostPerUnit", label: "Service Cost per Unit", kind: "number" }
        ]} />
        <div className="mt-4">
          <EntityForm action="recordReject" redirectTo={"/work-orders/" + id + "?tab=subkon"} submitLabel="Record Operation Reject" fields={[
            { name: "sourceType", label: "Source Type", kind: "text", defaultValue: "Operation" },
            { name: "sourceId", label: "Source ID", kind: "text", defaultValue: id },
            { name: "itemName", label: "Item Name", kind: "text", required: true },
            { name: "goodQuantity", label: "Good Quantity", kind: "number" },
            { name: "rejectQuantity", label: "Reject Quantity", kind: "number", required: true },
            { name: "reason", label: "Reason", kind: "text" },
            { name: "followUp", label: "Follow Up", kind: "select", options: [{ value: "Rework", label: "Rework" }, { value: "Scrap", label: "Scrap" }, { value: "Return", label: "Return" }] },
            { name: "unitCost", label: "Unit Cost", kind: "number" }
          ]} />
        </div>
      </div>
    )},
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{wo.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={wo.number} />
      <div className="mb-4 flex gap-2">
        <ActionButton action="workOrderAction" payload={{ workOrderId: id, woAction: "Start" }} label="Start" />
        <ActionButton action="workOrderAction" payload={{ workOrderId: id, woAction: "Complete" }} label="Complete" />
        <ActionButton action="workOrderAction" payload={{ workOrderId: id, woAction: "Cancel" }} label="Cancel" tone="danger" />
        <ActionButton action="createMaterialRequest" payload={{ workOrderId: id }} label="Create Material Request" tone="plain" />
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "overview"} basePath={"/work-orders/" + id} />
    </div>
  );
}
