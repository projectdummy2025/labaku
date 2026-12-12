// Daftar material requests: kartu status dan filter tanggal, tanpa tombol buat.
import Link from "next/link";
import { ListTable, PageHeader, StatusBadge, SummaryCard } from "@/components/ui";
import { requestStatuses } from "@/services/requestFlow";
import { readStore, todayText } from "@/services/store";

// Batas awal tanggal untuk pilihan rentang cepat.
function rangeStart(range: string): string {
  const today = new Date(todayText() + "T00:00:00");
  if (range === "Today") return todayText();
  if (range === "Last 7 Days") today.setDate(today.getDate() - 6);
  else if (range === "Last 30 Days") today.setDate(today.getDate() - 29);
  else return "";
  return today.toISOString().slice(0, 10);
}

// Halaman daftar permintaan material dari work order.
export default async function MaterialRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string; range?: string; from?: string; to?: string }> }) {
  const query = await searchParams;
  const data = await readStore();
  const start = query.range === "Custom" ? (query.from ?? "") : rangeStart(query.range ?? "");
  const end = query.range === "Custom" ? (query.to ?? "") : "";
  // Saring menurut kartu status dan rentang tanggal yang dipilih.
  const requests = data.materialRequests.filter((request) => {
    if (query.status && request.status !== query.status) return false;
    if (start && request.requestedDate < start) return false;
    if (end && request.requestedDate > end) return false;
    return true;
  });
  const rows = requests.map((request) => ({
    id: request.id, href: "/material-requests/" + request.id,
    searchText: request.number + " " + request.requestedBy,
    cells: [request.number, data.workOrders.find((wo) => wo.id === request.workOrderId)?.number ?? "-", request.requestedBy, request.requestedDate, <StatusBadge key="s" value={request.status} />]
  }));
  return (
    <div>
      <PageHeader title="Material Requests" />
      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-5">
        {requestStatuses.map((status) => (
          <SummaryCard key={status} label={status} count={data.materialRequests.filter((item) => item.status === status).length} href={"/material-requests?status=" + encodeURIComponent(status)} />
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        {["All Time", "Today", "Last 7 Days", "Last 30 Days"].map((range) => (
          <Link key={range} href={"/material-requests?range=" + encodeURIComponent(range)} className="rounded border bg-white px-3 py-1.5">{range}</Link>
        ))}
        <form method="get" className="flex items-center gap-2">
          <input type="hidden" name="range" value="Custom" />
          <input type="date" name="from" defaultValue={query.from ?? ""} className="rounded border px-2 py-1.5" />
          <input type="date" name="to" defaultValue={query.to ?? ""} className="rounded border px-2 py-1.5" />
          <button type="submit" className="rounded border bg-white px-3 py-1.5">Apply</button>
          <Link href="/material-requests" className="rounded border bg-white px-3 py-1.5">Clear Filter</Link>
        </form>
      </div>
      <ListTable headers={["Request ID", "Work Order", "Requested By", "Requested Date", "Status"]} rows={rows} />
    </div>
  );
}
