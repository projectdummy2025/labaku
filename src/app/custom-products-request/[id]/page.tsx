// Detail permintaan produk custom dan aksi buat produk.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { InfoRow, PageHeader, Section, StatusBadge } from "@/components/ui";
import { productHpp } from "@/services/multiBom";
import { readStore } from "@/services/store";

// Halaman detail satu permintaan custom.
export default async function CustomRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const request = data.customRequests.find((item) => item.id === id);
  if (!request) return <p>Permintaan tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title={request.number} />
      <Section title="Request Specification">
        <InfoRow label="Requested Product" value={request.requestedName} />
        <InfoRow label="Quantity" value={request.requestedQuantity} />
        <InfoRow label="Specification" value={request.specification} />
        <InfoRow label="RFQ" value={data.requestsForQuote.find((r) => r.id === request.rfqId)?.number ?? "-"} />
        <InfoRow label="Customer" value={data.customers.find((c) => c.id === request.customerId)?.name ?? "-"} />
        <InfoRow label="Status" value={<StatusBadge value={request.status} />} />
      </Section>
      <div className="mb-4 flex gap-2">
        <ActionButton action="createProductFromRequest" payload={{ customRequestId: id }} label="Create Product From Request" />
      </div>
      <Section title="Fill CPR Detail">
        <p className="mb-3 text-sm text-slate-500">Pilih BOM yang ada; Base Price otomatis dari COGS BOM produk acuan bila diisi 0 tidak dipakai, isi harga dasar hasil hitungan COGS.</p>
        <EntityForm action="completeCustomRequest" redirectTo={"/custom-products-request/" + id} submitLabel="Complete CPR" fields={[
          { name: "customRequestId", label: "CPR ID", kind: "text", defaultValue: id },
          { name: "bomId", label: "BOM", kind: "select", options: data.billOfMaterials.map((bom) => ({ value: bom.id, label: bom.name + " (COGS " + productHpp(data, bom.productId, 0).totalCost + ")" })) },
          { name: "basePrice", label: "Base Price", kind: "number", required: true }
        ]} />
      </Section>
    </div>
  );
}
