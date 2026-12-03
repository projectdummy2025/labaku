// Detail produk.
import { ActionButton } from "@/components/ActionButton";
import { InfoRow, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu produk.
export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await readStore();
  const product = data.products.find((item) => item.id === id);
  if (!product) return <p>Produk tidak ditemukan.</p>;
  return (
    <div>
      <PageHeader title={product.name} />
      <Section title="Basic Information">
        <InfoRow label="SKU" value={product.sku} />
        <InfoRow label="Category" value={product.category} />
        <InfoRow label="Status" value={<StatusBadge value={product.status} />} />
      </Section>
      <Section title="Product Specification">
        <InfoRow label="Description" value={product.description} />
        <InfoRow label="Material" value={product.materialNote} />
        <InfoRow label="Dimensions" value={product.dimensions} />
        <InfoRow label="Weight" value={product.weight} />
      </Section>
      <Section title="Pricing & Logistics">
        <InfoRow label="Price (IDR)" value={formatRupiah(product.price)} />
        <InfoRow label="Lead Time" value={product.leadTimeDays + " hari"} />
        <InfoRow label="Minimum Order" value={product.minimumOrder} />
        <InfoRow label="Source" value={product.source} />
        <InfoRow label="Production Mode" value={product.productionMode ?? "MTO"} />
        <InfoRow label="Product Level" value={product.productLevel ?? "Final"} />
        <InfoRow label="Warehouse Stock" value={data.stockBalances.filter((b) => b.itemType === "Product" && b.itemId === id).map((b) => (data.warehouses.find((w) => w.id === b.warehouseId)?.name ?? b.warehouseId) + ": " + b.quantity).join(", ") || "-"} />
      </Section>
      {product.productionMode === "MTS" ? (
        <ActionButton action="createStockWorkOrder" payload={{ productId: id, quantity: "10" }} label="Create MTS Work Order (10)" />
      ) : <p className="text-sm text-slate-500">Mode MTO: work order hanya lahir dari order pelanggan.</p>}
    </div>
  );
}
