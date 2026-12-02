// Daftar routing.
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar routing.
export default function RoutingPage() {
  const data = readStore();
  const rows = data.routings.map((routing) => ({ id: routing.id, href: "/routing/" + routing.id, cells: [routing.name, routing.description, <StatusBadge key="s" value={routing.status} />, routing.createdAt] }));
  return (
    <div>
      <PageHeader title="Routing" actionHref="/routing/create" actionLabel="New Routing" />
      <ListTable headers={["Routing Name", "Description", "Status", "Created At"]} rows={rows} />
    </div>
  );
}
