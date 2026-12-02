// Form buat produk baru.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";

// Halaman buat produk.
export default function CreateProductPage() {
  return (
    <div>
      <PageHeader title="New Product" />
      <EntityForm action="createProduct" redirectTo="/products" submitLabel="Save Product" fields={[
        { name: "name", label: "Product Name", kind: "text", required: true },
        { name: "sku", label: "SKU", kind: "text", required: true },
        { name: "category", label: "Category", kind: "text", required: true },
        { name: "description", label: "Description", kind: "textarea" },
        { name: "materialNote", label: "Material", kind: "text" },
        { name: "dimensions", label: "Dimensions", kind: "text" },
        { name: "weight", label: "Weight", kind: "text" },
        { name: "price", label: "Price (IDR)", kind: "number", required: true },
        { name: "leadTimeDays", label: "Lead Time (days)", kind: "number" },
        { name: "minimumOrder", label: "Minimum Order Quantity", kind: "number" }
      ]} />
    </div>
  );
}
