// Daftar permintaan produk custom.
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar custom products request.
export default async function CustomRequestsPage() {
  const data = await readStore();
  const rows = data.customRequests.map((request) => ({
    id: request.id, href: "/custom-products-request/" + request.id,
    cells: [request.number, data.requestsForQuote.find((r) => r.id === request.rfqId)?.number ?? "-", data.customers.find((c) => c.id === request.customerId)?.name ?? "-", request.requestedName, request.requestedQuantity, request.createdAt, request.createdBy, <StatusBadge key="s" value={request.status} />]
  }));
  return (
    <div>
      <PageHeader title="Custom Products Request" />
      <ListTable headers={["CPR Number", "RFQ Number", "Customer Name", "Requested Product Name", "Requested Quantity", "Created Date", "Created By", "Status"]} rows={rows} />
    </div>
  );
}
