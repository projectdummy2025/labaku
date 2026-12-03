// Detail routing dan operasinya.
import { ListTable, PageHeader } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu routing.
export default async function RoutingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const routing = data.routings.find((item) => item.id === id);
  if (!routing) return <p>Routing tidak ditemukan.</p>;
  const centers = data.workCenters ?? [];
  return (
    <div>
      <PageHeader title={routing.name} />
      <p className="mb-4 text-sm text-slate-500">{routing.description}</p>
      <ListTable headers={["Operation Name", "Work Center", "Setup Time", "Run Time", "Hourly Rate"]} rows={routing.operations.map((op, index) => {
        const center = centers.find((item) => item.name === op.workCenter);
        return { id: String(index), cells: [op.name, op.workCenter, op.setupMinutes + " min", op.runMinutes + " min", center?.hourlyRate ? formatRupiah(center.hourlyRate) : "Tarif cadangan"] };
      })} />
    </div>
  );
}
