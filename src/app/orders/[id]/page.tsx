// Detail order: overview, products, invoices, shipment, logs, aksi status.
import { ActionButton } from "@/components/ActionButton";
import { EntityForm } from "@/components/EntityForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section, StatusBadge } from "@/components/ui";
import { formatRupiah, lineSubtotal, salesSummary } from "@/services/calculations";
import { readStore } from "@/services/store";

// Halaman detail satu order.
export default async function OrderDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const order = data.orders.find((item) => item.id === id);
  if (!order) return <p>Order tidak ditemukan.</p>;
  const invoices = data.invoices.filter((item) => item.orderId === id);
  const summary = salesSummary(order.lines, data.company.taxRatePercent);
  const tabs = [
    { key: "overview", label: "Overview", content: (
      <div>
        <Section title="Order Info">
          <InfoRow label="Order No" value={order.number} />
          <InfoRow label="Quote No" value={data.quotes.find((q) => q.id === order.quoteId)?.number ?? "-"} />
          <InfoRow label="Purchase Order No" value={order.purchaseOrderNumber || "-"} />
          <InfoRow label="Priority" value={order.priority} />
          <InfoRow label="Planned Start" value={order.plannedStart} />
          <InfoRow label="Planned End" value={order.plannedEnd} />
          <InfoRow label="Remarks" value={order.remarks || "-"} />
          <InfoRow label="Status" value={<StatusBadge value={order.status} />} />
          <InfoRow label="Total" value={formatRupiah(summary.total)} />
        </Section>
        <Section title="Products">
          <ListTable headers={["Product", "Quantity", "Unit Price", "Subtotal"]} rows={order.lines.map((line, index) => ({ id: String(index), cells: [line.productName, line.quantity, formatRupiah(line.unitPrice), formatRupiah(lineSubtotal(line))] }))} />
        </Section>
      </div>
    )},
    { key: "invoices", label: "Invoices", content: (
      <div>
        <div className="mb-3 flex gap-2">
          <ActionButton action="createInvoice" payload={{ orderId: id, type: "Down Payment" }} label="Add Invoice DP" />
          <ActionButton action="createInvoice" payload={{ orderId: id, type: "Remaining Payment" }} label="Add Invoice Remaining" tone="plain" />
        </div>
        <ListTable headers={["Invoice No", "Type", "Issue Date", "Due Date", "Payment Status", "Status"]} rows={invoices.map((invoice) => ({ id: invoice.id, href: "/invoices/" + invoice.id, cells: [invoice.number, invoice.type, invoice.issueDate, invoice.dueDate, invoice.paymentStatus, <StatusBadge key="s" value={invoice.status} />] }))} />
      </div>
    )},
    { key: "shipment", label: "Shipment Details", content: (
      <div>
        <Section title="Current Shipment">
          <InfoRow label="Courier" value={order.shipment.courier || "-"} />
          <InfoRow label="Tracking No" value={order.shipment.trackingNumber || "-"} />
          <InfoRow label="Ship Date" value={order.shipment.shipDate || "-"} />
          <InfoRow label="Delivery Date" value={order.shipment.deliveryDate || "-"} />
        </Section>
        <EntityForm action="updateShipment" redirectTo={"/orders/" + id + "?tab=shipment"} submitLabel="Save Shipment" fields={[
          { name: "orderId", label: "Order ID", kind: "text", defaultValue: id },
          { name: "courier", label: "Courier", kind: "text" },
          { name: "trackingNumber", label: "Tracking No", kind: "text" },
          { name: "shipDate", label: "Ship Date", kind: "date" },
          { name: "deliveryDate", label: "Delivery Date", kind: "date" }
        ]} />
      </div>
    )},
    { key: "logs", label: "Logs", content: <ul className="list-disc pl-5 text-sm">{order.logs.map((log, index) => <li key={index}>{log}</li>)}</ul> }
  ];
  return (
    <div>
      <PageHeader title={order.number} />
      <div className="mb-4 flex flex-wrap gap-2">
        <ActionButton action="confirmOrder" payload={{ orderId: id }} label="Confirm Order" />
        <ActionButton action="setOrderStatus" payload={{ orderId: id, status: "In Progress" }} label="In Progress" tone="plain" />
        <ActionButton action="setOrderStatus" payload={{ orderId: id, status: "Ready to Ship" }} label="Ready to Ship" tone="plain" />
        <ActionButton action="setOrderStatus" payload={{ orderId: id, status: "Completed" }} label="Completed" tone="plain" />
        <ActionButton action="setOrderStatus" payload={{ orderId: id, status: "Cancelled" }} label="Cancel" tone="danger" />
      </div>
      <Tabs tabs={tabs} activeKey={tab ?? "overview"} basePath={"/orders/" + id} />
    </div>
  );
}
