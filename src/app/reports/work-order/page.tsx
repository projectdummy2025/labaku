// Monitoring work order: ringkasan status, progres, dan beban work center.
import { ListTable, PageHeader, Section } from "@/components/ui";
import { workCenterLoads } from "@/services/planning";
import { workOrderReport } from "@/services/reports";
import { readStore } from "@/services/store";

// Halaman work order monitoring.
export default async function WorkOrderReportPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const params = await searchParams;
  const data = await readStore();
  const summary = workOrderReport(data, { fromDate: params.from ?? "", toDate: params.to ?? "" });
  const loads = workCenterLoads(data);
  const rows = data.workOrders.map((wo) => {
    const done = wo.operations.filter((op) => op.status === "Completed").length;
    const percent = wo.operations.length === 0 ? 0 : Math.round((done / wo.operations.length) * 100);
    return { id: wo.id, href: "/work-orders/" + wo.id, cells: [wo.number, data.orders.find((o) => o.id === wo.orderId)?.number ?? "-", wo.status, done + "/" + wo.operations.length, percent + "%"] };
  });
  return (
    <div>
      <PageHeader title="Work Order Monitoring" />
      <form method="get" className="mb-4 flex gap-2 text-sm">
        <input type="date" name="from" defaultValue={params.from ?? ""} className="rounded border px-2 py-1" />
        <input type="date" name="to" defaultValue={params.to ?? ""} className="rounded border px-2 py-1" />
        <button className="rounded bg-blue-600 px-3 py-1 text-white">Filter</button>
      </form>
      <Section title="Status Summary">
        <ListTable headers={["Status", "Count", "Documents"]} rows={summary.map((row, index) => ({ id: String(index), cells: [row.label, row.value, row.documents.join(", ") || "-"] }))} />
      </Section>
      <Section title="Work Center Load">
        <ListTable headers={["Work Center", "Load Minutes", "Daily Minutes", "Load %"]} rows={loads.map((load, index) => ({ id: String(index), cells: [load.workCenter, load.loadMinutes, load.dailyMinutes, load.loadPercent + "%"] }))} />
      </Section>
      <ListTable headers={["Work Order", "Order", "Status", "Operations Done", "Progress"]} rows={rows} />
    </div>
  );
}
