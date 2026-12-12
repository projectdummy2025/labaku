// Form buat vendor baru.
import { VendorForm } from "@/components/VendorForm";
import { PageHeader } from "@/components/ui";

// Halaman buat vendor.
export default function CreateVendorPage() {
  return (
    <div>
      <PageHeader title="New Vendor" />
      <VendorForm />
    </div>
  );
}
