// Laporan keuangan dari dokumen sumber dengan filter periode.
import { ListTable, PageHeader } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { financialReport } from "@/services/reports";
import { readStore } from "@/services/store";

// Halaman financial report.
export default async function FinancialReportPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const params = await searchParams;
  const data = await readStore();
  const rows = financialReport(data, { fromDate: params.from ?? "", toDate: params.to ?? "" });
  return (
    <div>
      <PageHeader title="Financial Report" />
      <form method="get" className="mb-4 flex gap-2 text-sm">
        <input type="date" name="from" defaultValue={params.from ?? ""} className="rounded border px-2 py-1" />
        <input type="date" name="to" defaultValue={params.to ?? ""} className="rounded border px-2 py-1" />
        <button className="rounded bg-blue-600 px-3 py-1 text-white">Filter</button>
      </form>
      <ListTable headers={["Metric", "Value", "Documents"]} rows={rows.map((row, index) => ({ id: String(index), cells: [row.label, formatRupiah(row.value), row.documents.join(", ") || "-"] }))} />
      <p className="mt-3 text-xs text-slate-500">Definisi: nilai order dan invoice adalah Total termasuk pajak dari dokumen pada periode terpilih.</p>
    </div>
  );
}
