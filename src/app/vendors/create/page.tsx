// Form buat vendor baru.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";

// Halaman buat vendor.
export default function CreateVendorPage() {
  return (
    <div>
      <PageHeader title="New Vendor" />
      <EntityForm action="createVendor" redirectTo="/vendors" submitLabel="Save Vendor" fields={[
        { name: "name", label: "Company Name", kind: "text", required: true },
        { name: "email", label: "Email", kind: "text" },
        { name: "phone", label: "Phone Number", kind: "text" },
        { name: "address", label: "Address", kind: "textarea" },
        { name: "country", label: "Country", kind: "text" },
        { name: "registrationType", label: "Registration Type", kind: "text" },
        { name: "registrationNumber", label: "Registration Number (NIB)", kind: "text" },
        { name: "taxNumber", label: "Tax Identification Number (NPWP)", kind: "text" }
      ]} />
    </div>
  );
}
