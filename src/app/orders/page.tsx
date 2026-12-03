// Daftar orders dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar order.
export default async function OrdersPage() {
  const data = await readStore();
  const statuses = ["Not Started", "Waiting for Approval", "Need Revision", "Confirmed", "In Progress", "Ready to Ship", "On Shipping", "Completed", "Cancelled"];
  const rows = data.orders.map((order) => ({
    id: order.id, href: "/orders/" + order.id,
    cells: [order.number, data.quotes.find((q) => q.id === order.quoteId)?.number ?? "-", data.customers.find((c) => c.id === order.customerId)?.name ?? "-", order.priority, order.plannedStart, order.plannedEnd, order.createdBy, order.createdAt, <StatusBadge key="s" value={order.status} />]
  }));
  return (
    <div>
      <PageHeader title="Orders" />
      <div className="mb-4 grid grid-cols-3 gap-4 md:grid-cols-9">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.orders.filter((o) => o.status === status).length} />)}
      </div>
      <ListTable headers={["Order No", "Quote No", "Customer Name", "Priority", "Planned Start", "Planned End", "Created By", "Created At", "Status"]} rows={rows} />
    </div>
  );
}
