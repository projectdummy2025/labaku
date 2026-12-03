// Daftar customers.
import { ListTable, PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman daftar customer.
export default async function CustomersPage() {
  const data = await readStore();
  const rows = data.customers.map((customer) => ({ id: customer.id, href: "/customers/" + customer.id, cells: [customer.name, customer.email, customer.phone, customer.country, customer.screeningStatus] }));
  return (
    <div>
      <PageHeader title="Customers" actionHref="/customers/create" actionLabel="New Customer" />
      <ListTable headers={["Customer Name", "Email", "Phone", "Country", "Screening Status"]} rows={rows} />
    </div>
  );
}
