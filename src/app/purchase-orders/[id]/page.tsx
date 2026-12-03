// Detail PO: details, invoices & payments, receipt, 3-ways match, documents, logs.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { UploadForm } from "@/components/UploadForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah, salesSummary } from "@/services/calculations";
import { threeWayMatch } from "@/services/multiBom";
import { readStore } from "@/services/store";

// Halaman detail satu purchase order.
export default async function PurchaseOrderDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const po = data.purchaseOrders.find((item) => item.id === id);
  if (!po) return <p>Purchase order tidak ditemukan.</p>;
  const summary = salesSummary(po.lines.map((line) => ({ productId: "", productName: line.itemName, quantity: line.quantity, unitPrice: line.unitPrice, discountPercent: 0, notes: "" })), po.taxRatePercent);
  const match = threeWayMatch(data, id);
  const tabs = [
    { key: "details", label: "PO Details", content: (
      <div>
        <Section title="PO Info">
          <InfoRow label="Vendor" value={data.vendors.find((v) => v.id === po.vendorId)?.name ?? "-"} />
          <InfoRow label="PO Date" value={po.poDate} />
          <InfoRow label="Expected Delivery" value={po.expectedDeliveryDate} />
          <InfoRow label="Currency" value={po.currency} />
          <InfoRow label="Payment Status" value={po.paymentStatus} />
          <InfoRow label="Status" value={<StatusBadge value={po.status} />} />
        </Section>
        <ListTable headers={["Type", "Item Name", "Description", "WO Ref", "Qty", "Unit Price", "Subtotal"]} rows={po.lines.map((line, index) => ({ id: String(index), cells: [line.type, line.itemName, line.description, line.workOrderRef || "-", line.quantity, formatRupiah(line.unitPrice), formatRupiah(line.quantity * line.unitPrice)] }))} />
        <Section title="Summary">
          <InfoRow label="Subtotal" value={formatRupiah(summary.subtotal)} />
          <InfoRow label="Tax" value={formatRupiah(summary.tax)} />
          <InfoRow label="Total" value={formatRupiah(summary.total)} />
        </Section>
      </div>
    )},
    { key: "subkon", label: "Subkon / Row Body", content: (
      <div>
        <Section title="Subkon Tracking">
          <InfoRow label="PO Type" value={po.poType ?? "Material"} />
          <InfoRow label="Sent Item" value={po.sentItemName ?? "-"} />
          <InfoRow label="Sent Qty" value={po.sentQuantity ?? 0} />
          <InfoRow label="Returned Qty" value={po.returnedQuantity ?? 0} />
          <InfoRow label="Service Cost per Unit" value={formatRupiah(po.serviceCostPerUnit ?? 0)} />
          <InfoRow label="Vendor Status" value={po.vendorStatus ?? "-"} />
          <InfoRow label="Released to Vendor" value={po.released ? "Yes" : "No"} />
        </Section>
        <div className="mb-4">
          <EntityForm action="releaseToVendor" redirectTo={"/purchase-orders/" + id + "?tab=subkon"} submitLabel="Release to Vendor" fields={[
            { name: "purchaseOrderId", label: "PO ID", kind: "text", defaultValue: id },
            { name: "proofAttachmentId", label: "Proof Attachment ID (upload via /api/upload)", kind: "text", required: true }
          ]} />
        </div>
        <EntityForm action="receiveSubcontract" redirectTo={"/purchase-orders/" + id + "?tab=subkon"} submitLabel="Receive Subkon Goods" fields={[
          { name: "purchaseOrderId", label: "PO ID", kind: "text", defaultValue: id },
          { name: "goodQuantity", label: "Good Quantity", kind: "number", required: true },
          { name: "rejectQuantity", label: "Reject Quantity", kind: "number" },
          { name: "reason", label: "Reject Reason", kind: "text" },
          { name: "followUp", label: "Reject Follow Up", kind: "select", options: [{ value: "Return", label: "Return" }, { value: "Rework", label: "Rework" }, { value: "Scrap", label: "Scrap" }] },
          { name: "unitCost", label: "Unit Cost (Scrap)", kind: "number" }
        ]} />
        <div className="mt-4">
          <EntityForm action="receiveRowBody" redirectTo={"/purchase-orders/" + id + "?tab=subkon"} submitLabel="Receive Row Body PO" fields={[
            { name: "purchaseOrderId", label: "PO ID", kind: "text", defaultValue: id },
            { name: "goodQuantity", label: "Good Quantity", kind: "number", required: true },
            { name: "rejectQuantity", label: "Reject Quantity", kind: "number" },
            { name: "reason", label: "Reject Reason", kind: "text" },
            { name: "followUp", label: "Follow Up", kind: "select", options: [{ value: "Return", label: "Return" }, { value: "Scrap", label: "Scrap" }, { value: "Rework", label: "Rework" }] }
          ]} />
        </div>
      </div>
    )},
    { key: "payments", label: "Invoices & Payments", content: <p className="text-sm">Payment status: {po.paymentStatus}. Total PO {formatRupiah(summary.total)}.</p> },
    { key: "receipt", label: "Receipt", content: (
      <div>
        <ListTable headers={["Received Date", "Item Name", "Quantity", "Notes"]} rows={po.receipts.map((receipt) => ({ id: receipt.id, cells: [receipt.receivedDate, receipt.itemName, receipt.quantity, receipt.notes] }))} />
        <div className="mt-4">
          <EntityForm action="addReceipt" redirectTo={"/purchase-orders/" + id + "?tab=receipt"} submitLabel="Add Receipt" fields={[
            { name: "purchaseOrderId", label: "PO ID", kind: "text", defaultValue: id },
            { name: "itemName", label: "Item Name", kind: "text", required: true },
            { name: "quantity", label: "Quantity", kind: "number", required: true },
            { name: "notes", label: "Notes", kind: "text" }
          ]} />
        </div>
      </div>
    )},
    { key: "match", label: "3-Ways Match", content: (
      <div>
        <Section title="3-Ways Match">
          <InfoRow label="Status" value={<StatusBadge value={match.status} />} />
          <InfoRow label="PO Amount" value={formatRupiah(match.poAmount)} />
          <InfoRow label="Received Amount" value={formatRupiah(match.receivedAmount)} />
          <InfoRow label="Vendor Invoice Amount" value={formatRupiah(match.invoiceAmount)} />
          <InfoRow label="Detail" value={match.detail} />
        </Section>
        <EntityForm action="saveVendorInvoice" redirectTo={"/purchase-orders/" + id + "?tab=match"} submitLabel="Save Vendor Invoice" fields={[
          { name: "purchaseOrderId", label: "PO ID", kind: "text", defaultValue: id },
          { name: "invoiceNumber", label: "Vendor Invoice Number", kind: "text", required: true },
          { name: "invoiceAmount", label: "Vendor Invoice Amount", kind: "number", required: true }
        ]} />
      </div>
    )},
    { key: "documents", label: "Documents", content: (
      <div>
        <ListTable headers={["File Name", "Size", "Uploaded By", "Date"]} rows={(data.attachments ?? []).filter((item) => item.entity === "PurchaseOrder" && item.entityId === id).map((item) => ({ id: item.id, cells: [item.fileName, item.sizeBytes + " byte", item.uploadedBy, item.createdAt.slice(0, 10)] }))} />
        <div className="mt-4"><UploadForm entity="PurchaseOrder" entityId={id} /></div>
      </div>
    )},
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{po.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={po.number} />
      <div className="mb-4 flex gap-2">
        <ActionButton action="approvePurchaseOrder" payload={{ purchaseOrderId: id }} label="Approve PO" />
        <ActionButton action="setPurchaseStatus" payload={{ purchaseOrderId: id, status: "Issued" }} label="Issue PO" />
        <ActionButton action="setPurchaseStatus" payload={{ purchaseOrderId: id, status: "Completed" }} label="Complete PO" tone="plain" />
        <ActionButton action="setPurchaseStatus" payload={{ purchaseOrderId: id, status: "Cancelled" }} label="Cancel PO" tone="danger" />
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "details"} basePath={"/purchase-orders/" + id} />
    </div>
  );
}
