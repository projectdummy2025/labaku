// Daftar users.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar pengguna.
export default async function UsersPage() {
  const data = await readStore();
  const rows = data.users.map((user) => ({ id: user.id, cells: [user.name, user.email, data.userGroups.find((g) => g.id === user.groupId)?.name ?? "-", <StatusBadge key="s" value={user.status} />] }));
  return (
    <div>
      <PageHeader title="Users" />
      <ListTable headers={["Name", "Email", "Group", "Status"]} rows={rows} />
      <div className="mt-6">
        <EntityForm action="createUser" redirectTo="/user-management/users" submitLabel="Add User" fields={[
          { name: "name", label: "Name", kind: "text", required: true },
          { name: "email", label: "Email", kind: "text" },
          { name: "groupId", label: "Group", kind: "select", options: data.userGroups.map((g) => ({ value: g.id, label: g.name })) }
        ]} />
      </div>
    </div>
  );
}
