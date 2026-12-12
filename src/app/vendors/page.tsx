// Daftar vendors sesuai temuan: Name, Alias, PIC Name, Phone, Status.
import Link from "next/link";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar vendor dengan filter status.
export default async function VendorsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const data = await readStore();
  // Filter status All, Active, atau Inactive.
  const vendors = data.vendors.filter((vendor) => !status || status === "All" || vendor.status === status);
  const rows = vendors.map((vendor) => ({
    id: vendor.id, href: "/vendors/" + vendor.id,
    searchText: vendor.name + " " + vendor.alias,
    cells: [vendor.name, vendor.alias || "-", vendor.picName || "-", vendor.picPhone || vendor.phone || "-", <StatusBadge key="s" value={vendor.status} />]
  }));
  return (
    <div>
      <PageHeader title="Vendors" actionHref="/vendors/create" actionLabel="New Vendor" />
      <div className="mb-3 flex gap-2 text-sm">
        {["All", "Active", "Inactive"].map((option) => (
          <Link key={option} href={"/vendors?status=" + option} className="rounded border bg-white px-3 py-1.5">{option}</Link>
        ))}
      </div>
      <ListTable headers={["Name", "Alias", "PIC Name", "Phone", "Status"]} rows={rows} />
    </div>
  );
}
