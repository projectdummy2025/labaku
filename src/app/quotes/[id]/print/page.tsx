// Halaman cetak quote sederhana sebagai pengganti PDF.
import { formatRupiah, lineSubtotal, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman cetak satu quote.
export default async function QuotePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const quote = data.quotes.find((item) => item.id === id);
  if (!quote) return <p>Quote tidak ditemukan.</p>;
  const summary = salesSummary(quote.lines, quote.taxRatePercent);
  return (
    <div className="mx-auto max-w-2xl bg-white p-8">
      <h1 className="mb-2 text-2xl font-bold">Quote {quote.number}</h1>
      <p className="mb-4 text-sm">{data.company.companyName} — {data.company.address}</p>
      <table className="mb-4 w-full text-sm">
        <thead><tr className="border-b text-left"><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
        <tbody>
          {quote.lines.map((line, index) => (
            <tr key={index} className="border-b"><td>{line.productName}</td><td>{line.quantity}</td><td>{formatRupiah(line.unitPrice)}</td><td>{formatRupiah(lineSubtotal(line))}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="text-right text-sm">Subtotal: {formatRupiah(summary.subtotal)}<br />Tax: {formatRupiah(summary.tax)}<br /><strong>Total: {formatRupiah(summary.total)}</strong></p>
      <p className="mt-4 text-xs text-slate-500">Cetak halaman ini dari browser untuk menyimpan sebagai PDF.</p>
    </div>
  );
}
