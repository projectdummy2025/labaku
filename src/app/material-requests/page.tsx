// Daftar material requests.
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar permintaan material.
export default async function MaterialRequestsPage() {
  const data = await readStore();
  const rows = data.materialRequests.map((request) => ({
    id: request.id, href: "/material-requests/" + request.id,
    cells: [request.number, data.workOrders.find((wo) => wo.id === request.workOrderId)?.number ?? "-", request.requestedBy, request.requestedDate, <StatusBadge key="s" value={request.status} />]
  }));
  return (
    <div>
      <PageHeader title="Material Requests" />
      <ListTable headers={["Request ID", "Work Order", "Requested By", "Requested Date", "Status"]} rows={rows} />
    </div>
  );
}
