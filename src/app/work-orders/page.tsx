// Daftar work orders dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar work order.
export default async function WorkOrdersPage() {
  const data = await readStore();
  const statuses = ["Not Started", "Ready to Process", "In Progress", "Completed", "Cancelled"];
  const rows = data.workOrders.map((wo) => ({
    id: wo.id, href: "/work-orders/" + wo.id,
    cells: [wo.number, data.orders.find((o) => o.id === wo.orderId)?.number ?? "-", data.products.find((p) => p.id === wo.productId)?.name ?? "-", wo.quantity, wo.priority, wo.plannedDate, wo.createdBy, wo.costing.status, <StatusBadge key="s" value={wo.status} />]
  }));
  return (
    <div>
      <PageHeader title="Work Orders" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-5">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.workOrders.filter((wo) => wo.status === status).length} />)}
      </div>
      <ListTable headers={["Work Order No.", "Order Number", "Product", "Qty", "Priority", "Planned Date", "Created By", "Costing Status", "WO Status"]} rows={rows} />
    </div>
  );
}
