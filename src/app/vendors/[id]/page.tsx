// Detail vendor: kartu Vendor Information dan PIC Information, tanpa tab.
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { InfoRow, PageHeader, Section, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman detail satu vendor.
export default async function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const vendor = data.vendors.find((item) => item.id === id);
  if (!vendor) return <p>Vendor tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title={vendor.name} />
      <div className="mb-3 flex items-center gap-2">
        <StatusBadge value={vendor.status} />
        <Link href={"/vendors/" + id + "/edit"} className="rounded border bg-white px-3 py-1.5 text-sm">Edit Vendor</Link>
        <ActionButton action="deleteVendor" payload={{ id }} label="Delete" tone="danger" />
      </div>
      <Section title="Vendor Information">
        <InfoRow label="Alias" value={vendor.alias || "-"} />
        <InfoRow label="Address" value={vendor.address || "-"} />
        <InfoRow label="Country" value={vendor.country || "-"} />
        <InfoRow label="Registration Type" value={vendor.registrationType || "-"} />
        <InfoRow label="Registration Number (NIB)" value={vendor.registrationNumber || "-"} />
        <InfoRow label="Tax Identification Number (NPWP)" value={vendor.taxNumber || "-"} />
      </Section>
      <Section title="Person in Charge (PIC) Information">
        <InfoRow label="PIC Name" value={vendor.picName || "-"} />
        <InfoRow label="PIC Email" value={vendor.picEmail || vendor.email || "-"} />
        <InfoRow label="PIC Phone Number" value={vendor.picPhone || vendor.phone || "-"} />
      </Section>
    </div>
  );
}
