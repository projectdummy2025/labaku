// Daftar purchase orders dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { formatRupiah, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman daftar purchase order.
export default async function PurchaseOrdersPage() {
  const data = await readStore();
  const statuses = ["Draft", "Waiting for Approval", "Issued", "Completed", "Need Revision", "Cancelled"];
  const rows = data.purchaseOrders.map((po) => {
    const total = salesSummary(po.lines.map((line) => ({ productId: "", productName: line.itemName, quantity: line.quantity, unitPrice: line.unitPrice, discountPercent: 0, notes: "" })), po.taxRatePercent).total;
    return { id: po.id, href: "/purchase-orders/" + po.id, cells: [po.number, data.vendors.find((v) => v.id === po.vendorId)?.name ?? "-", formatRupiah(total), po.poDate, po.createdAt, po.paymentStatus, <StatusBadge key="s" value={po.status} />] };
  });
  return (
    <div>
      <PageHeader title="Purchase Orders" actionHref="/purchase-orders/create" actionLabel="New PO" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-6">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.purchaseOrders.filter((po) => po.status === status).length} />)}
      </div>
      <ListTable headers={["PO No", "Vendor Name", "Total Amount", "PO Date", "Created Date", "Payment Status", "PO Status"]} rows={rows} />
    </div>
  );
}
