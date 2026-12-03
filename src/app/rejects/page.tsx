// Daftar catatan reject dan tindak lanjutnya.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader } from "@/components/ui";
import { formatRupiah } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman daftar reject.
export default async function RejectsPage() {
  const data = await readStore();
  const rows = data.rejectRecords.map((record) => ({
    id: record.id,
    cells: [record.date, record.sourceType, record.itemName, record.goodQuantity, record.rejectQuantity, record.reason, record.followUp, formatRupiah(record.costImpact)]
  }));
  return (
    <div>
      <PageHeader title="Reject Records" />
      <ListTable headers={["Date", "Source", "Item", "Good Qty", "Reject Qty", "Reason", "Follow Up", "Cost Impact"]} rows={rows} />
      <div className="mt-6">
        <EntityForm action="recordReject" redirectTo="/rejects" submitLabel="Record Reject" fields={[
          { name: "sourceType", label: "Source Type", kind: "select", options: [{ value: "Receipt", label: "Receipt" }, { value: "Operation", label: "Operation" }] },
          { name: "sourceId", label: "Source ID", kind: "text" },
          { name: "itemName", label: "Item Name", kind: "text", required: true },
          { name: "goodQuantity", label: "Good Quantity", kind: "number" },
          { name: "rejectQuantity", label: "Reject Quantity", kind: "number", required: true },
          { name: "reason", label: "Reason", kind: "text" },
          { name: "followUp", label: "Follow Up", kind: "select", options: [{ value: "Rework", label: "Rework" }, { value: "Scrap", label: "Scrap" }, { value: "Return", label: "Return to Vendor" }] },
          { name: "unitCost", label: "Unit Cost", kind: "number" }
        ]} />
      </div>
    </div>
  );
}
