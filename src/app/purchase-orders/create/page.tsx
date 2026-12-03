// Form buat purchase order baru dengan satu PO line awal.
import { EntityForm } from "@/components/EntityForm";
import { PageHeader } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman buat purchase order.
export default async function CreatePurchaseOrderPage() {
  const data = await readStore();
  return (
    <div>
      <PageHeader title="New Purchase Order" />
      <EntityForm action="createPurchaseOrder" redirectTo="/purchase-orders" submitLabel="Submit for Approval" lineLabel="PO Lines" fields={[
        { name: "vendorId", label: "Vendor", kind: "select", required: true, options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
        { name: "poDate", label: "PO Date", kind: "date", required: true },
        { name: "expectedDeliveryDate", label: "Expected Delivery Date", kind: "date" },
        { name: "currency", label: "Currency", kind: "select", required: true, options: data.currencies.map((c) => ({ value: c.code, label: c.code })) },
        { name: "taxRatePercent", label: "Tax Rate %", kind: "number", defaultValue: "11" },
        { name: "notes", label: "Notes & Terms", kind: "textarea" },
        { name: "mode", label: "Mode", kind: "select", options: [{ value: "submit", label: "Submit for Approval" }, { value: "draft", label: "Save Draft" }] }
      ]} lineFields={[
        { name: "type", label: "Type", kind: "text", defaultValue: "Material" },
        { name: "itemName", label: "Item Name", kind: "text", required: true },
        { name: "description", label: "Description", kind: "text" },
        { name: "workOrderRef", label: "WO Ref", kind: "text" },
        { name: "quantity", label: "Qty", kind: "number", required: true },
        { name: "unitPrice", label: "Unit Price", kind: "number", required: true }
      ]} />
      <h2 className="mb-2 mt-6 font-semibold">PO Subkon</h2>
      <EntityForm action="createSubkonPo" redirectTo="/purchase-orders" submitLabel="Create Subkon PO" fields={[
        { name: "vendorId", label: "Vendor Subkon", kind: "select", required: true, options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
        { name: "sentItemName", label: "Sent Item Name", kind: "text", required: true },
        { name: "sentQuantity", label: "Sent Quantity", kind: "number", required: true },
        { name: "serviceCostPerUnit", label: "Service Cost per Unit", kind: "number" },
        { name: "workOrderRef", label: "WO Ref", kind: "text" },
        { name: "expectedDeliveryDate", label: "Expected Return Date", kind: "date" }
      ]} />
      <h2 className="mb-2 mt-6 font-semibold">PO Row Body</h2>
      <EntityForm action="createRowBodyPo" redirectTo="/purchase-orders" submitLabel="Create Row Body PO" fields={[
        { name: "vendorId", label: "Vendor", kind: "select", required: true, options: data.vendors.map((v) => ({ value: v.id, label: v.name })) },
        { name: "productId", label: "Row Body Product", kind: "select", required: true, options: data.products.filter((p) => p.productLevel === "Row Body" || p.productLevel === "Finishing").map((p) => ({ value: p.id, label: p.name })) },
        { name: "quantity", label: "Quantity", kind: "number", required: true },
        { name: "unitPrice", label: "Unit Price", kind: "number", required: true },
        { name: "taxRatePercent", label: "Tax Rate %", kind: "number", defaultValue: "11" },
        { name: "expectedDeliveryDate", label: "Expected Delivery Date", kind: "date" }
      ]} />
    </div>
  );
}
