// Detail material request: baris fulfillable dan shortage.
import { Tabs } from "@/components/Tabs";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu permintaan material.
export default async function MaterialRequestDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const request = data.materialRequests.find((item) => item.id === id);
  if (!request) return <p>Material request tidak ditemukan.</p>;
  const tabs = [
    { key: "lines", label: "Material Requests", content: (
      <ListTable headers={["No", "Type", "Material", "Requested Qty", "Fulfillable Qty", "Shortage Qty", "Status"]} rows={request.lines.map((line, index) => ({ id: String(index), cells: [index + 1, "Material", data.materials.find((m) => m.id === line.materialId)?.name ?? line.materialId, line.requestedQty, line.fulfillableQty, line.shortageQty, <StatusBadge key="s" value={line.status} />] }))} />
    )},
    { key: "related", label: "Related Request", content: <p className="text-sm">Work Order terkait: {data.workOrders.find((wo) => wo.id === request.workOrderId)?.number ?? "-"}</p> },
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{request.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={request.number} />
      <Tabs tabs={tabs} activeKey={tab ?? "lines"} basePath={"/material-requests/" + id} />
    </div>
  );
}
