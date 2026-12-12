// Form edit vendor.
import { VendorForm } from "@/components/VendorForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman edit satu vendor.
export default async function EditVendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const vendor = data.vendors.find((item) => item.id === id);
  if (!vendor) return <p>Vendor tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title="Edit Vendor" />
      <VendorForm vendor={vendor} />
    </div>
  );
}
