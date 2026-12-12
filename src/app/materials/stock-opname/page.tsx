// Halaman Stock Opname Material: daftar dan alur Upload, Mapping, Review.
import Link from "next/link";
import { OpnamePanel } from "@/components/OpnamePanel";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman stock opname; dokumen aktif dipilih lewat query id atau yang terbaru.
export default async function StockOpnamePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const data = await readStore();
  const active = data.materialStockOpnames.find((item) => item.id === id)
    ?? [...data.materialStockOpnames].reverse().find((item) => item.status === "mapping" || item.status === "review")
    ?? [...data.materialStockOpnames].reverse()[0];
  const mappings = active ? data.uploadMappings.filter((item) => item.refType === "material_stock_opname" && item.refId === active.id) : [];
  const items = active ? data.materialStockOpnameItems.filter((item) => item.opnameId === active.id) : [];
  const logs = active ? data.activityLogs.filter((item) => item.refType === "material_stock_opname" && item.refId === active.id) : [];
  const history = [...data.materialStockOpnames].reverse().map((opname) => ({
    id: opname.id,
    href: "/materials/stock-opname?id=" + opname.id,
    cells: [opname.number, opname.sourceFile ?? "-", opname.opnameBy, opname.createdAt, opname.totalData,
      <StatusBadge key="s" value={opname.status} />]
  }));
  return (
    <div>
      <PageHeader title="Stock Opname" />
      <p className="mb-3 text-sm"><Link href="/materials" className="text-blue-600">← Materials</Link></p>
      <OpnamePanel opname={active} mappings={mappings} items={items} batches={data.stockBatches} logs={logs} />
      <ListTable headers={["Stock Opname No", "Source File", "Stock Opname By", "Created At", "Total Data", "Status"]} rows={history} />
    </div>
  );
}
