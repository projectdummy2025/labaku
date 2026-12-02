// Detail routing dan operasinya.
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu routing.
export default async function RoutingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = readStore();
  const routing = data.routings.find((item) => item.id === id);
  if (!routing) return <p>Routing tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title={routing.name} />
      <p className="mb-4 text-sm text-slate-500">{routing.description}</p>
      <ListTable headers={["Operation Name", "Work Center", "Setup Time", "Run Time"]} rows={routing.operations.map((op, index) => ({ id: String(index), cells: [op.name, op.workCenter, op.setupMinutes + " min", op.runMinutes + " min"] }))} />
    </div>
  );
}
