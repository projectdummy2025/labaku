// Katalog produk dengan toggle List dan Grid.
import Link from "next/link";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman katalog produk.
export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const data = await readStore();
  const rows = data.products.map((product) => ({
    id: product.id, href: "/products/" + product.id,
    cells: [product.name, product.sku, product.category, formatRupiah(product.price), product.leadTimeDays + " hari", product.source, <StatusBadge key="s" value={product.status} />]
  }));
  return (
    <div>
      <PageHeader title="Product Catalog" actionHref="/products/create" actionLabel="New Product" />
      <div className="mb-4 flex gap-2 text-sm">
        <Link href="/products?view=list" className="rounded border bg-white px-3 py-1">List</Link>
        <Link href="/products?view=grid" className="rounded border bg-white px-3 py-1">Grid</Link>
      </div>
      {view === "grid" ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {data.products.map((product) => (
            <Link key={product.id} href={"/products/" + product.id} className="rounded-lg border bg-white p-4">
              <div className="font-semibold">{product.name}</div>
              <div className="text-sm text-slate-500">{product.sku} — {product.category}</div>
              <div className="mt-2 font-bold">{formatRupiah(product.price)}</div>
            </Link>
          ))}
        </div>
      ) : (
        <ListTable headers={["Product Name", "SKU", "Category", "Price (IDR)", "Lead Time", "Source", "Status"]} rows={rows} />
      )}
    </div>
  );
}
