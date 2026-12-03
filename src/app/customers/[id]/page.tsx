// Detail customer beserta person in charge.
import { InfoRow, ListTable, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu customer.
export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const customer = data.customers.find((item) => item.id === id);
  if (!customer) return <p>Customer tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title={customer.name} />
      <Section title="Customer Info">
        <InfoRow label="Email" value={customer.email} />
        <InfoRow label="Phone" value={customer.phone} />
        <InfoRow label="Country" value={customer.country} />
        <InfoRow label="Address" value={customer.address} />
        <InfoRow label="Tag" value={customer.tag} />
        <InfoRow label="Screening Status" value={customer.screeningStatus} />
      </Section>
      <Section title="Person In Charge">
        <ListTable headers={["Name", "Email", "Phone", "Position"]} rows={customer.persons.map((person, index) => ({ id: String(index), cells: [person.name, person.email, person.phone, person.position] }))} />
      </Section>
    </div>
  );
}
