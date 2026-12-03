// Detail grup: anggota dan matriks izin.
import { ListTable, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu grup pengguna.
export default async function UserGroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const group = data.userGroups.find((item) => item.id === id);
  if (!group) return <p>Grup tidak ditemukan.</p>;
  const members = data.users.filter((user) => user.groupId === id);
  const modules = Object.keys(group.permissions);
  return (
    <div>
      <PageHeader title={group.name} />
      <Section title="Members">
        <ListTable headers={["Name", "Email", "Status"]} rows={members.map((user) => ({ id: user.id, cells: [user.name, user.email, user.status] }))} />
      </Section>
      <Section title="Permission Matrix">
        <ListTable headers={["Module", "View", "Create", "Edit", "Delete"]} rows={modules.map((moduleName, index) => {
          const perms = group.permissions[moduleName] ?? [];
          return { id: String(index), cells: [moduleName, perms.includes("View") ? "Yes" : "-", perms.includes("Create") ? "Yes" : "-", perms.includes("Edit") ? "Yes" : "-", perms.includes("Delete") ? "Yes" : "-"] };
        })} />
      </Section>
    </div>
  );
}
