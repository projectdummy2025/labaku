// Daftar vendors.
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar vendor.
export default async function VendorsPage() {
  const data = await readStore();
  const rows = data.vendors.map((vendor) => ({ id: vendor.id, href: "/vendors/" + vendor.id, cells: [vendor.name, vendor.email, vendor.phone, vendor.country, vendor.registrationType] }));
  return (
    <div>
      <PageHeader title="Vendors" actionHref="/vendors/create" actionLabel="New Vendor" />
      <ListTable headers={["Vendor Name", "Email", "Phone", "Country", "Registration Type"]} rows={rows} />
    </div>
  );
}
