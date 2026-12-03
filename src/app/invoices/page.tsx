// Daftar invoices dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { formatRupiah, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman daftar invoice.
export default async function InvoicesPage() {
  const data = await readStore();
  const statuses = ["Issued", "Paid", "Void", "Cancelled", "Need Revision"];
  const rows = data.invoices.map((invoice) => {
    const order = data.orders.find((o) => o.id === invoice.orderId);
    return {
      id: invoice.id, href: "/invoices/" + invoice.id,
      cells: [invoice.number, order?.number ?? "-", invoice.type, data.customers.find((c) => c.id === order?.customerId)?.name ?? "-", invoice.issueDate, invoice.dueDate, formatRupiah(salesSummary(invoice.lines, invoice.taxRatePercent).total), invoice.paymentStatus, <StatusBadge key="s" value={invoice.status} />]
    };
  });
  return (
    <div>
      <PageHeader title="Invoices" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-5">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.invoices.filter((i) => i.status === status).length} />)}
      </div>
      <ListTable headers={["Invoice No", "Order No", "Type", "Customer", "Issue Date", "Due Date", "Total Due (IDR)", "Payment Status", "Status"]} rows={rows} />
    </div>
  );
}
