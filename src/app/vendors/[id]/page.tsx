// Detail vendor beserta purchase order terkait.
import { InfoRow, ListTable, PageHeader, Section } from "@/components/ui";
import { formatRupiah, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu vendor.
export default async function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const vendor = data.vendors.find((item) => item.id === id);
  if (!vendor) return <p>Vendor tidak ditemukan.</p>;
  const orders = data.purchaseOrders.filter((item) => item.vendorId === id);
  return (
    <div>
      <PageHeader title={vendor.name} />
      <Section title="Vendor Info">
        <InfoRow label="Email" value={vendor.email} />
        <InfoRow label="Phone" value={vendor.phone} />
        <InfoRow label="Country" value={vendor.country} />
        <InfoRow label="Address" value={vendor.address} />
        <InfoRow label="Registration Number" value={vendor.registrationNumber} />
        <InfoRow label="NPWP" value={vendor.taxNumber} />
      </Section>
      <Section title="Purchase Orders">
        <ListTable headers={["PO No", "PO Date", "Total", "Payment Status", "Status"]} rows={orders.map((po) => ({ id: po.id, href: "/purchase-orders/" + po.id, cells: [po.number, po.poDate, formatRupiah(salesSummary(po.lines.map((line) => ({ productId: "", productName: line.itemName, quantity: line.quantity, unitPrice: line.unitPrice, discountPercent: 0, notes: "" })), po.taxRatePercent).total), po.paymentStatus, po.status] }))} />
      </Section>
    </div>
  );
}
