// Detail material request: tab baris, related request, dan logs.
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu permintaan material.
export default async function MaterialRequestDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const request = data.materialRequests.find((item) => item.id === id);
  if (!request) return <p>Material request tidak ditemukan.</p>;
  const workOrder = data.workOrders.find((wo) => wo.id === request.workOrderId);
  // Request lain dari work order yang sama untuk tab Related Request.
  const related = data.materialRequests.filter((item) => item.workOrderId === request.workOrderId && item.id !== request.id);
  // Pada New Request dan Cancelled angka ketersediaan tampil "-".
  const hideQty = request.status === "New Request" || request.status === "Cancelled";
  const tabs = [
    { key: "lines", label: "Material Requests", content: (
      <ListTable headers={["No", "Type", "Material", "Requested Qty", "Fulfillable Qty", "Shortage Qty", "Status"]} rows={request.lines.map((line, index) => {
        const material = data.materials.find((item) => item.id === line.materialId);
        return {
          id: String(index),
          cells: [index + 1, <StatusBadge key="t" value={line.lineType ?? "BOM"} />, (material?.name ?? line.materialId) + (material?.code ? " (" + material.code + ")" : ""), line.requestedQty, hideQty ? "-" : line.fulfillableQty, hideQty ? "-" : line.shortageQty, <StatusBadge key="s" value={line.status} />]
        };
      })} />
    )},
    { key: "related", label: "Related Request", content: (
      <ListTable headers={["Request ID", "Work Order", "Requested By", "Requested Date", "Status"]} rows={related.map((item) => ({
        id: item.id, href: "/material-requests/" + item.id,
        cells: [item.number, workOrder?.number ?? "-", item.requestedBy, item.requestedDate, <StatusBadge key="s" value={item.status} />]
      }))} />
    )},
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{request.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={request.number} />
      <Section title="Request Information">
        <InfoRow label="Status" value={<StatusBadge value={request.status} />} />
        <InfoRow label="Work Order" value={workOrder ? <Link href={"/work-orders/" + workOrder.id} className="text-blue-700 underline">{workOrder.number}</Link> : "-"} />
        <InfoRow label="Requested By" value={request.requestedBy} />
        <InfoRow label="Requested Date" value={request.requestedDate} />
      </Section>
      <Tabs tabs={tabs} activeKey={tab ?? "lines"} basePath={"/material-requests/" + id} />
      <div className="mt-3 flex gap-2">
        {request.status === "New Request" && <ActionButton action="requestAction" payload={{ id, transition: "cancel" }} label="Cancel Request" tone="danger" />}
        {request.status === "New Request" && <ActionButton action="requestAction" payload={{ id, transition: "start" }} label="Start Preparation" />}
        {request.status === "Preparing" && <ActionButton action="requestAction" payload={{ id, transition: "advance" }} label="Start Transferring" />}
        {request.status === "Transferring" && <ActionButton action="requestAction" payload={{ id, transition: "advance" }} label="Complete Request" />}
      </div>
    </div>
  );
}
