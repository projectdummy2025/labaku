// Daftar routing.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman daftar routing.
export default async function RoutingPage() {
  const data = await readStore();
  const rows = data.routings.map((routing) => ({ id: routing.id, href: "/routing/" + routing.id, cells: [routing.name, routing.description, <StatusBadge key="s" value={routing.status} />, routing.createdAt] }));
  const centers = data.workCenters ?? [];
  return (
    <div>
      <PageHeader title="Routing" actionHref="/routing/create" actionLabel="New Routing" />
      <ListTable headers={["Routing Name", "Description", "Status", "Created At"]} rows={rows} />
      <div className="mt-6">
        <Section title="Work Centers">
          <ListTable headers={["Work Center", "Daily Minutes", "Hourly Rate"]} rows={centers.map((center) => ({ id: center.id, cells: [center.name, center.dailyMinutes, center.hourlyRate ? formatRupiah(center.hourlyRate) : "Tarif cadangan"] }))} />
          <div className="mt-4">
            <EntityForm action="updateWorkCenterRate" redirectTo="/routing" submitLabel="Simpan Tarif" fields={[
              { name: "workCenterId", label: "Work Center", kind: "select", required: true, options: centers.map((c) => ({ value: c.id, label: c.name })) },
              { name: "hourlyRate", label: "Tarif Per Jam (0 = tarif cadangan)", kind: "number" },
              { name: "dailyMinutes", label: "Kapasitas Menit Per Hari (opsional)", kind: "number" }
            ]} />
          </div>
        </Section>
      </div>
    </div>
  );
}
