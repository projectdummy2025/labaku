// Detail RFQ: customer info, products, attachments, logs, aksi approve dan view quote.
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah, lineSubtotal } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu RFQ.
export default async function RfqDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const rfq = data.requestsForQuote.find((item) => item.id === id);
  if (!rfq) return <p>RFQ tidak ditemukan.</p>;
  const quote = data.quotes.find((item) => item.rfqId === id);
  const customer = data.customers.find((item) => item.id === rfq.customerId);
  const tabs = [
    { key: "customer", label: "Customer Info", content: (
      <Section title="Customer Info">
        <InfoRow label="Customer" value={customer?.name ?? "-"} />
        <InfoRow label="RFQ Date" value={rfq.rfqDate} />
        <InfoRow label="Expected Delivery" value={rfq.expectedDeliveryDate} />
        <InfoRow label="Source" value={rfq.source} />
        <InfoRow label="Submission Status" value={<StatusBadge value={rfq.submissionStatus} />} />
        <InfoRow label="Processing Status" value={rfq.processingStatus} />
      </Section>
    )},
    { key: "products", label: "Products", content: (
      <ListTable headers={["Product", "Quantity", "Unit Price", "Subtotal", "Notes"]} rows={rfq.lines.map((line, index) => ({ id: String(index), cells: [line.productName, line.quantity, formatRupiah(line.unitPrice), formatRupiah(lineSubtotal(line)), line.notes] }))} />
    )},
    { key: "attachments", label: "Attachments", content: <p className="text-sm text-slate-500">Tidak ada lampiran pada demo lokal.</p> },
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{rfq.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={rfq.number} />
      <div className="mb-4 flex gap-2">
        <ActionButton action="approveRfq" payload={{ rfqId: id }} label="Approve RFQ" />
        {quote ? <Link href={"/quotes/" + quote.id} className="rounded bg-slate-600 px-3 py-1.5 text-sm text-white">View Quote</Link> : null}
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "customer"} basePath={"/rfq/" + id} />
    </div>
  );
}
