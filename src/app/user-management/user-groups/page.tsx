// Daftar user groups.
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar grup pengguna.
export default async function UserGroupsPage() {
  const data = await readStore();
  const rows = data.userGroups.map((group) => ({ id: group.id, href: "/user-management/user-groups/" + group.id, cells: [group.name, group.description, group.createdAt] }));
  return (
    <div>
      <PageHeader title="User Groups" />
      <ListTable headers={["Name", "Description", "Created"]} rows={rows} />
    </div>
  );
}
