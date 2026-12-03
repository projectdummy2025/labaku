// Form buat RFQ baru dengan baris produk dinamis.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman buat RFQ.
export default async function CreateRfqPage() {
  const data = await readStore();
  return (
    <div>
      <PageHeader title="New RFQ" />
      <EntityForm action="createRfq" redirectTo="/rfq" submitLabel="Submit RFQ" lineLabel="Products" fields={[
        { name: "customerId", label: "Customer", kind: "select", required: true, options: data.customers.map((c) => ({ value: c.id, label: c.name })) },
        { name: "rfqDate", label: "RFQ Date", kind: "date" },
        { name: "expectedDeliveryDate", label: "Expected Delivery Date", kind: "date" },
        { name: "source", label: "Source", kind: "text" },
        { name: "notes", label: "Notes", kind: "textarea" },
        { name: "mode", label: "Mode", kind: "select", options: [{ value: "submit", label: "Submit" }, { value: "draft", label: "Save Draft" }] }
      ]} lineFields={[
        { name: "productId", label: "Product", kind: "select", required: true, options: data.products.map((p) => ({ value: p.id, label: p.name })) },
        { name: "productName", label: "Product Name", kind: "text" },
        { name: "quantity", label: "Quantity", kind: "number", required: true },
        { name: "unitPrice", label: "Unit Price", kind: "number" },
        { name: "discountPercent", label: "Discount %", kind: "number" },
        { name: "notes", label: "Notes", kind: "text" }
      ]} />
    </div>
  );
}
