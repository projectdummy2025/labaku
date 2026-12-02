// Form buat customer baru termasuk person in charge.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";

// Halaman buat customer.
export default function CreateCustomerPage() {
  return (
    <div>
      <PageHeader title="New Customer" />
      <EntityForm action="createCustomer" redirectTo="/customers" submitLabel="Save Customer" fields={[
        { name: "name", label: "Customer Name", kind: "text", required: true },
        { name: "email", label: "Email", kind: "text" },
        { name: "phone", label: "Phone Number", kind: "text" },
        { name: "country", label: "Country", kind: "text" },
        { name: "address", label: "Address", kind: "textarea" },
        { name: "tag", label: "Customer Tag", kind: "text" },
        { name: "identifierType", label: "Business Identifier Type", kind: "text" },
        { name: "identifierNumber", label: "Business Identifier Number", kind: "text" },
        { name: "personName", label: "Person In Charge Name", kind: "text" },
        { name: "personEmail", label: "Person Email", kind: "text" },
        { name: "personPhone", label: "Person Phone", kind: "text" },
        { name: "personPosition", label: "Person Position", kind: "text" }
      ]} />
    </div>
  );
}
