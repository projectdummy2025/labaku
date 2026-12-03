// Laporan inventori per gudang tahap dari saldo stok.
import { ListTable, PageHeader, SummaryCard } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { inventoryReport } from "@/services/reports";
import { readStore } from "@/services/store";

// Halaman inventory report.
export default async function InventoryReportPage() {
  const data = await readStore();
  const rows = inventoryReport(data);
  const totalValue = rows.reduce((sum, row) => sum + row.value, 0);
  const byClass = ["A", "B", "C"].map((cls) => ({ cls, value: data.materials.filter((m) => m.abcClass === cls).reduce((sum, m) => sum + m.stockQty * m.price, 0) }));
  return (
    <div>
      <PageHeader title="Inventory Report" />
      <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryCard label="Total Materials" count={data.materials.length} />
        {byClass.map((row) => <SummaryCard key={row.cls} label={"ABC " + row.cls + " items"} count={data.materials.filter((m) => m.abcClass === row.cls).length} />)}
      </div>
      <p className="mb-4 text-sm">Total Inventory Value (semua gudang): {formatRupiah(totalValue)}</p>
      <h2 className="mb-2 font-semibold">Value per Warehouse</h2>
      <ListTable headers={["Warehouse", "Value", "Items"]} rows={rows.map((row, index) => ({ id: String(index), cells: [row.label, formatRupiah(row.value), row.documents.length + " item"] }))} />
      <p className="mt-3 text-xs text-slate-500">Definisi: nilai = saldo gudang x harga material atau harga katalog produk.</p>
    </div>
  );
}
