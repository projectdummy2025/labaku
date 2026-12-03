// Detail quote: products, ringkasan pajak, bank, terms, logs, download.
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah, lineSubtotal, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu quote.
export default async function QuoteDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const quote = data.quotes.find((item) => item.id === id);
  if (!quote) return <p>Quote tidak ditemukan.</p>;
  const summary = salesSummary(quote.lines, quote.taxRatePercent);
  const tabs = [
    { key: "products", label: "Products", content: (
      <div>
        <ListTable headers={["Product", "Quantity", "Unit Price", "Discount", "Subtotal"]} rows={quote.lines.map((line, index) => ({ id: String(index), cells: [line.productName, line.quantity, formatRupiah(line.unitPrice), line.discountPercent + "%", formatRupiah(lineSubtotal(line))] }))} />
        <Section title="Summary">
          <InfoRow label="Subtotal" value={formatRupiah(summary.subtotal)} />
          <InfoRow label="Tax" value={formatRupiah(summary.tax)} />
          <InfoRow label="Total" value={formatRupiah(summary.total)} />
        </Section>
        <div className="mt-4">
          <EntityForm action="updateQuoteLines" redirectTo={"/quotes/" + id} submitLabel="Save Lines" lineLabel="Products" fields={[
            { name: "quoteId", label: "Quote ID", kind: "text", defaultValue: id }
          ]} lineFields={[
            { name: "productId", label: "Product", kind: "select", options: data.products.map((p) => ({ value: p.id, label: p.name })) },
            { name: "productName", label: "Product Name", kind: "text" },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "unitPrice", label: "Unit Price", kind: "number", required: true },
            { name: "discountPercent", label: "Discount %", kind: "number" },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
        </div>
      </div>
    )},
    { key: "customer", label: "Customer Info", content: (
      <Section title="Customer Info">
        <InfoRow label="Customer" value={data.customers.find((c) => c.id === quote.customerId)?.name ?? "-"} />
        <InfoRow label="RFQ No" value={data.requestsForQuote.find((r) => r.id === quote.rfqId)?.number ?? "-"} />
        <InfoRow label="Currency" value={quote.currency} />
        <InfoRow label="Down Payment" value={quote.downPaymentPercent + "%"} />
        <InfoRow label="Valid Until" value={quote.validUntil} />
        <InfoRow label="Customer Approval" value={quote.approvalStatus} />
        <InfoRow label="Status" value={<StatusBadge value={quote.status} />} />
      </Section>
    )},
    { key: "bank", label: "Bank Account", content: (
      <Section title="Bank Account">
        <InfoRow label="Bank" value={data.company.bankName} />
        <InfoRow label="Account" value={data.company.bankAccount} />
        <InfoRow label="Holder" value={data.company.bankHolder} />
      </Section>
    )},
    { key: "terms", label: "Terms and Conditions", content: <p className="text-sm">{data.company.quoteTerms}</p> },
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{quote.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={quote.number} />
      <div className="mb-4 flex gap-2">
        <ActionButton action="approveQuote" payload={{ quoteId: id }} label="Approve Quote" />
        <a href={"/api/pdf?type=quote&id=" + id} className="rounded bg-slate-600 px-3 py-1.5 text-sm text-white">Download PDF</a>
        <Link href={"/quotes/" + id + "/print"} className="rounded bg-slate-400 px-3 py-1.5 text-sm text-white">Print View</Link>
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "products"} basePath={"/quotes/" + id} />
    </div>
  );
}
