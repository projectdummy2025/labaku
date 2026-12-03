// Daftar RFQ dengan kartu status.
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar RFQ.
export default async function RfqPage() {
  const data = await readStore();
  const statuses = ["New", "Draft", "Submitted", "Approved", "Rejected", "Need Revision"];
  const rows = data.requestsForQuote.map((rfq) => ({
    id: rfq.id, href: "/rfq/" + rfq.id,
    cells: [rfq.number, data.customers.find((c) => c.id === rfq.customerId)?.name ?? "-", rfq.createdBy, rfq.createdAt, rfq.source, <StatusBadge key="s" value={rfq.submissionStatus} />, rfq.processingStatus]
  }));
  return (
    <div>
      <PageHeader title="Request for Quotes" actionHref="/rfq/create" actionLabel="New RFQ" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-6">
        {statuses.map((status) => <SummaryCard key={status} label={status} count={data.requestsForQuote.filter((r) => r.submissionStatus === status).length} />)}
      </div>
      <ListTable headers={["RFQ Number", "Customer Name", "Created By", "Created At", "Source", "Submission Status", "Processing Status"]} rows={rows} />
    </div>
  );
}
