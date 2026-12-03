// Detail invoice: overview, payment verification, logs, aksi void dan send.
import { ActionButton } from "@/components/ActionButton";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah, lineSubtotal, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu invoice.
export default async function InvoiceDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const invoice = data.invoices.find((item) => item.id === id);
  if (!invoice) return <p>Invoice tidak ditemukan.</p>;
  const summary = salesSummary(invoice.lines, invoice.taxRatePercent);
  const tabs = [
    { key: "overview", label: "Overview", content: (
      <div>
        <ListTable headers={["Item", "Quantity", "Unit Price", "Subtotal"]} rows={invoice.lines.map((line, index) => ({ id: String(index), cells: [line.productName, line.quantity, formatRupiah(line.unitPrice), formatRupiah(lineSubtotal(line))] }))} />
        <Section title="Summary">
          <InfoRow label="Subtotal" value={formatRupiah(summary.subtotal)} />
          <InfoRow label="Tax" value={formatRupiah(summary.tax)} />
          <InfoRow label="Total" value={formatRupiah(summary.total)} />
          <InfoRow label="Type" value={invoice.type} />
          <InfoRow label="Payment Status" value={invoice.paymentStatus} />
          <InfoRow label="Status" value={<StatusBadge value={invoice.status} />} />
        </Section>
        <Section title="Bank Transfer">
          <InfoRow label="Bank" value={data.company.bankName} />
          <InfoRow label="Account" value={data.company.bankAccount} />
          <InfoRow label="Holder" value={data.company.bankHolder} />
        </Section>
        <p className="text-sm text-slate-500">{data.company.invoiceTerms}</p>
      </div>
    )},
    { key: "payment", label: "Payment Verification", content: (
      <div>
        <p className="mb-3 text-sm">Status pembayaran saat ini: {invoice.paymentStatus}. Verifikasi mengubah invoice menjadi Paid.</p>
        <ActionButton action="verifyPayment" payload={{ invoiceId: id }} label="Verify Payment" />
      </div>
    )},
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{invoice.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={invoice.number} />
      <div className="mb-4 flex gap-2">
        <ActionButton action="sendInvoice" payload={{ invoiceId: id }} label="Send to Customer" tone="plain" />
        <a href={"/api/pdf?type=invoice&id=" + id} className="rounded bg-slate-600 px-3 py-1.5 text-sm text-white">Download PDF</a>
        <ActionButton action="voidInvoice" payload={{ invoiceId: id }} label="Void" tone="danger" />
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "overview"} basePath={"/invoices/" + id} />
    </div>
  );
}
