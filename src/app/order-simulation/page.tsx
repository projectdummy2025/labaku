// Order simulation: estimasi material, durasi, COGS dari BOM.
import { InfoRow, ListTable, PageHeader, Section } from "@/components/ui";
import { estimatedDuration, forecastedCogs, formatRupiah, materialNeed } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman order simulation dengan hasil dari query string.
export default async function OrderSimulationPage({ searchParams }: { searchParams: Promise<{ productId?: string; quantity?: string }> }) {
  const { productId, quantity } = await searchParams;
  const data = await readStore();
  const qty = Number(quantity ?? 0);
  const product = data.products.find((item) => item.id === productId);
  const bom = product ? data.billOfMaterials.find((item) => item.productId === product.id) : undefined;
  const routing = bom ? data.routings.find((item) => item.id === bom.routingId) : undefined;
  return (
    <div>
      <PageHeader title="Order Simulation" />
      <form method="get" className="mb-4 max-w-xl space-y-3 rounded-lg border bg-white p-4">
        <label className="block text-sm"><span className="mb-1 block font-medium">Product</span>
          <select name="productId" className="w-full rounded border px-2 py-1.5" defaultValue={productId ?? ""}>
            <option value="">Pilih produk...</option>
            {data.products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Quantity</span>
          <input name="quantity" type="number" defaultValue={quantity ?? ""} className="w-full rounded border px-2 py-1.5" />
        </label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Customer</span>
          <select name="customerId" className="w-full rounded border px-2 py-1.5">
            {data.customers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Delivery Date</span>
          <input name="deliveryDate" type="date" className="w-full rounded border px-2 py-1.5" />
        </label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Priority</span>
          <select name="priority" className="w-full rounded border px-2 py-1.5"><option>Normal</option><option>High</option><option>Low</option></select>
        </label>
        <button className="rounded bg-blue-600 px-4 py-2 text-sm text-white">Simulate</button>
      </form>
      {product && bom && qty > 0 ? (
        <div>
          <Section title="Simulation Result">
            <InfoRow label="Product" value={product.name} />
            <InfoRow label="Quantity" value={qty} />
            <InfoRow label="Estimated Duration" value={routing ? estimatedDuration(routing, qty) + " menit" : "-"} />
            <InfoRow label="COGS per unit" value={formatRupiah(forecastedCogs(bom, data.materials))} />
            <InfoRow label="Total COGS" value={formatRupiah(forecastedCogs(bom, data.materials) * qty)} />
          </Section>
          <ListTable headers={["Material", "Required Qty", "Unit", "Stock Qty"]} rows={bom.lines.map((line, index) => {
            const material = data.materials.find((m) => m.id === line.materialId);
            return { id: String(index), cells: [material?.name ?? line.materialId, materialNeed(line.quantity, line.wastePercent, qty), line.unit, material?.stockQty ?? 0] };
          })} />
        </div>
      ) : <p className="text-sm text-slate-500">Pilih produk dan quantity lalu klik Simulate.</p>}
    </div>
  );
}
