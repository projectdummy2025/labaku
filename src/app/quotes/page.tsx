// Daftar quotes dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar quote.
export default async function QuotesPage() {
  const data = await readStore();
  const statuses = ["Draft", "Submitted", "Issued", "Approved", "Rejected", "Need Revision"];
  const rows = data.quotes.map((quote) => ({
    id: quote.id, href: "/quotes/" + quote.id,
    cells: [quote.number, data.requestsForQuote.find((r) => r.id === quote.rfqId)?.number ?? "-", data.customers.find((c) => c.id === quote.customerId)?.name ?? "-", quote.createdBy, quote.createdAt, quote.validUntil, <StatusBadge key="s" value={quote.status} />]
  }));
  return (
    <div>
      <PageHeader title="Quotes" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-6">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.quotes.filter((q) => q.status === status).length} />)}
      </div>
      <ListTable headers={["Quote No", "RFQ No", "Customer Name", "Created By", "Created At", "Valid Until", "Status"]} rows={rows} />
    </div>
  );
}
