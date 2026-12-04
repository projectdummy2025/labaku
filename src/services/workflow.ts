// Alur bisnis yang nyambung: RFQ ke Quote ke Order ke Work Order ke Invoice.
import type { Invoice, MaterialRequest, Quote, SalesOrder, StoreData, WorkOrder } from "@/types/models";
import { availabilityStatus, fulfillableSplit, requestHeaderStatus, salesSummary } from "./calculations";
import { actualCosting, changeBalance, consumeBatches, explodeBom, findBom, moveStock, oldestBatch, warehouseForLevel } from "./multiBom";
import { availableStock } from "./warehouse";
import { materialNeed } from "./calculations";
import { recordAudit } from "./audit";
import { triggerNotification } from "./notifications";
import { planChildOrders } from "./planning";
import { makeId, nextNumber, todayText } from "./store";

// Transisi status yang sah per dokumen.
export const allowedTransitions: Record<string, string[]> = {
  rfq: ["Draft", "Submitted", "Approved", "Rejected", "Need Revision"],
  quote: ["Draft", "Submitted", "Issued", "Approved", "Rejected", "Need Revision"],
  order: ["Not Started", "Waiting for Approval", "Need Revision", "Confirmed", "In Progress", "Ready to Ship", "On Shipping", "Completed", "Cancelled"],
  workOrder: ["Not Started", "Ready to Process", "In Progress", "Completed", "Cancelled"],
  invoice: ["Issued", "Paid", "Void", "Cancelled", "Need Revision"],
  purchaseOrder: ["Draft", "Waiting for Approval", "Issued", "Completed", "Need Revision", "Cancelled"]
};

// Cek apakah status tujuan termasuk kosakata dokumen.
export function canTransition(kind: string, nextStatus: string): boolean {
  const list = allowedTransitions[kind] ?? [];
  return list.includes(nextStatus);
}

// Setujui RFQ lalu buat quote draft dari RFQ itu.
export function approveRfq(data: StoreData, rfqId: string): Quote | null {
  const rfq = data.requestsForQuote.find((item) => item.id === rfqId);
  if (!rfq || rfq.submissionStatus === "Approved") return null;
  rfq.submissionStatus = "Approved";
  rfq.processingStatus = "Quote Created";
  rfq.logs.push("RFQ disetujui, quote dibuat");
  const quote: Quote = {
    id: makeId("quo"), number: nextNumber(data, "quote", "QUO"), rfqId: rfq.id, customerId: rfq.customerId,
    currency: "IDR", downPaymentPercent: 50, validUntil: rfq.expectedDeliveryDate || todayText(),
    taxRatePercent: data.company.taxRatePercent, lines: rfq.lines.map((line) => ({ ...line })),
    approvalStatus: "Pending", status: "Draft", createdBy: "Admin Demo", createdAt: todayText(),
    logs: ["Quote dibuat dari " + rfq.number]
  };
  data.quotes.push(quote);
  recordAudit(data, "Admin Demo", "RequestForQuote", rfq.id, "Approve", rfq.number + " disetujui");
  triggerNotification(data, "Quote Created", "Quote " + quote.number + " dibuat dari " + rfq.number);
  return quote;
}

// Setujui quote lalu buat order dari quote itu.
export function approveQuote(data: StoreData, quoteId: string): SalesOrder | null {
  const quote = data.quotes.find((item) => item.id === quoteId);
  if (!quote || quote.status === "Approved") return null;
  quote.status = "Approved";
  quote.approvalStatus = "Approved";
  quote.logs.push("Quote disetujui, order dibuat");
  const order: SalesOrder = {
    id: makeId("ord"), number: nextNumber(data, "order", "ORD"), quoteId: quote.id, customerId: quote.customerId,
    purchaseOrderNumber: "", priority: "Normal", plannedStart: todayText(), plannedEnd: quote.validUntil,
    actualStart: "", actualEnd: "", remarks: "", lines: quote.lines.map((line) => ({ ...line })),
    shipment: { courier: "", trackingNumber: "", shipDate: "", deliveryDate: "" },
    status: "Not Started", createdBy: "Admin Demo", createdAt: todayText(),
    logs: ["Order dibuat dari " + quote.number]
  };
  data.orders.push(order);
  createOrderInvoice(data, order.id, "Down Payment");
  order.logs.push("Invoice Down Payment dibuat otomatis");
  recordAudit(data, "Admin Demo", "Quote", quote.id, "Approve", quote.number + " disetujui");
  triggerNotification(data, "Quote Approved", "Quote " + quote.number + " disetujui");
  return order;
}

// Selesaikan Custom Products Request: produk masuk katalog dengan BOM dan
// harga dasar dari COGS BOM, lalu RFQ asal lanjut ke Quote.
export function completeCustomRequest(data: StoreData, requestId: string, bomId: string, basePrice: number): boolean {
  const request = data.customRequests.find((item) => item.id === requestId);
  if (!request || request.status === "Completed") return false;
  const product = {
    id: makeId("prd"), name: request.requestedName, sku: "PRD-" + String(data.products.length + 1).padStart(3, "0"),
    category: "Custom", price: basePrice, leadTimeDays: 14, minimumOrder: 1, source: "Custom",
    productionMode: "MTO", productLevel: "Final", description: request.specification,
    materialNote: "", dimensions: "", weight: "", status: "Active" as const
  };
  data.products.push(product);
  const bom = data.billOfMaterials.find((item) => item.id === bomId);
  if (bom) bom.productId = product.id;
  request.status = "Completed";
  const rfq = data.requestsForQuote.find((item) => item.id === request.rfqId);
  if (rfq) {
    rfq.processingStatus = "Product Ready";
    rfq.lines = rfq.lines.map((line) => ({ ...line, productId: product.id, productName: product.name, unitPrice: basePrice }));
    rfq.logs.push("Produk custom selesai, RFQ lanjut ke Quote");
  }
  recordAudit(data, "Admin Demo", "CustomRequest", request.id, "Complete", request.number + " selesai");
  triggerNotification(data, "Custom Product Completed", "Produk custom " + product.name + " masuk katalog");
  return true;
}

// Konfirmasi order lalu buat work order per baris produk dari BOM.
export function confirmOrder(data: StoreData, orderId: string): WorkOrder[] {
  const order = data.orders.find((item) => item.id === orderId);
  if (!order || order.status === "Confirmed") return [];
  order.status = "Confirmed";
  order.logs.push("Order dikonfirmasi, work order dibuat");
  const created: WorkOrder[] = [];
  for (const line of order.lines) {
    const bom = data.billOfMaterials.find((item) => item.productId === line.productId && item.status === "Active");
    const routing = bom ? data.routings.find((item) => item.id === bom.routingId) : undefined;
    const workOrder: WorkOrder = {
      id: makeId("wo"), number: nextNumber(data, "workOrder", "WO"), orderId: order.id, productId: line.productId,
      quantity: line.quantity, priority: order.priority, plannedDate: order.plannedStart,
      operations: (routing?.operations ?? []).map((operation) => ({ name: operation.name, workCenter: operation.workCenter, status: "Not Started", startedAt: "", endedAt: "" })),
      materials: (bom ? explodeBom(data, bom, line.quantity) : []).map((need) => ({ materialId: need.materialId, requiredQty: Math.ceil(need.quantity), issuedQty: 0, status: "Pending" })),
      costing: { materialCost: 0, laborCost: 0, subcontractCost: 0, overheadCost: 0, totalCost: 0, costPerUnit: 0, status: "Open" },
      status: "Ready to Process", createdBy: "Admin Demo", createdAt: todayText(),
      logs: ["Work order dibuat dari " + order.number]
    };
    workOrder.costing = actualCosting(data, workOrder);
    data.workOrders.push(workOrder);
    created.push(workOrder);
    createMaterialRequest(data, workOrder);
    // MRP berjenjang: work order anak untuk komponen yang stoknya kurang.
    const children = planChildOrders(data, workOrder);
    for (const child of children) createMaterialRequest(data, child);
    created.push(...children);
  }
  recordAudit(data, "Admin Demo", "SalesOrder", order.id, "Confirm", order.number + " dikonfirmasi");
  triggerNotification(data, "Order Confirmed", "Order " + order.number + " dikonfirmasi");
  return created;
}

// Buat material request dari kebutuhan work order terhadap stok.
// Batch dipilih pada tahap persiapan: batch tertua tampil pertama.
export function createMaterialRequest(data: StoreData, workOrder: WorkOrder): MaterialRequest {
  const rawWarehouse = data.warehouses.find((item) => item.code === "WH-RAW");
  const lines = workOrder.materials.map((need) => {
    const material = data.materials.find((item) => item.id === need.materialId);
    // Ketersediaan diperiksa di Gudang Bahan, gudang yang benar untuk material.
    // Definisi yang dipakai sama dengan MRP: stok tersedia sesudah reservasi,
    // bukan saldo fisik, supaya stok yang sudah direservasi tidak terhitung dua kali.
    const stock = rawWarehouse ? availableStock(data, rawWarehouse.id, "Material", need.materialId) : (material?.stockQty ?? 0);
    const split = fulfillableSplit(need.requiredQty, stock);
    return { materialId: need.materialId, requestedQty: need.requiredQty, fulfillableQty: split.fulfillableQty, shortageQty: split.shortageQty, status: availabilityStatus(need.requiredQty, stock), batchId: oldestBatch(data, need.materialId) };
  });
  const request: MaterialRequest = {
    id: makeId("mr"), number: nextNumber(data, "materialRequest", "MR"), workOrderId: workOrder.id,
    requestedBy: "Admin Demo", requestedDate: todayText(), lines,
    status: requestHeaderStatus(lines.map((line) => line.status)),
    logs: ["Permintaan dibuat dari " + workOrder.number]
  };
  data.materialRequests.push(request);
  return request;
}

// Buat invoice DP atau pelunasan dari order, berbasis Total termasuk pajak.
// Invoice pelunasan hanya bisa dibuat sesudah Down Payment berstatus Paid.
export function createOrderInvoice(data: StoreData, orderId: string, type: string): Invoice | null {
  const order = data.orders.find((item) => item.id === orderId);
  const quote = order ? data.quotes.find((item) => item.id === order.quoteId) : undefined;
  if (!order) return null;
  if (type === "Remaining Payment") {
    const downPayment = data.invoices.find((item) => item.orderId === order.id && item.type === "Down Payment" && item.status !== "Void");
    if (downPayment && downPayment.status !== "Paid") return null;
  }
  const existing = data.invoices.find((item) => item.orderId === order.id && item.type === type && item.status !== "Void");
  if (existing) return existing;
  const summary = salesSummary(order.lines, data.company.taxRatePercent);
  const downPaymentPercent = quote?.downPaymentPercent ?? 50;
  const downPaymentAmount = Math.round((summary.total * downPaymentPercent) / 100);
  const percent = type === "Down Payment" ? downPaymentPercent : 100 - downPaymentPercent;
  const amount = type === "Down Payment" ? downPaymentAmount : summary.total - downPaymentAmount;
  const invoice: Invoice = {
    id: makeId("inv"), number: nextNumber(data, "invoice", "INV"), orderId: order.id, type,
    issueDate: todayText(), dueDate: todayText(), taxRatePercent: data.company.taxRatePercent,
    lines: [{ productId: "", productName: order.number + " (" + type + " " + percent + "%)", quantity: 1, unitPrice: amount, discountPercent: 0, notes: "" }],
    paymentStatus: "Waiting for Payment", status: "Issued", logs: ["Invoice " + type + " dibuat"]
  };
  data.invoices.push(invoice);
  return invoice;
}

// Verifikasi pembayaran invoice menjadi Paid, berbasis bukti pembayaran.
export function verifyPayment(data: StoreData, invoiceId: string, proofName = "", actor = "Admin Demo"): boolean {
  const invoice = data.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status !== "Issued") return false;
  invoice.status = "Paid";
  invoice.paymentStatus = "Payment Confirmed";
  invoice.logs.push("Pembayaran terverifikasi" + (proofName ? " (bukti: " + proofName + ")" : ""));
  recordAudit(data, actor, "Invoice", invoice.id, "VerifyPayment", invoice.number + " Paid");
  triggerNotification(data, "Invoice Paid", "Invoice " + invoice.number + " terbayar");
  return true;
}

// Sesuaikan stok material dan catat transaksinya.
// Saldo Gudang Bahan diubah dengan selisih yang sama supaya stok material
// dan saldo gudang selalu sama, tidak bisa berbeda sendiri.
export function adjustStock(data: StoreData, materialId: string, delta: number, notes: string): boolean {
  const material = data.materials.find((item) => item.id === materialId);
  if (!material) return false;
  const stockBefore = material.stockQty;
  material.stockQty = Math.max(0, material.stockQty + delta);
  const appliedDelta = material.stockQty - stockBefore;
  const rawWarehouse = data.warehouses.find((item) => item.code === "WH-RAW");
  if (rawWarehouse) changeBalance(data, rawWarehouse.id, "Material", material.id, appliedDelta);
  data.stockTransactions.push({
    id: makeId("trx"), materialId, date: todayText(), type: "Adjustment", quantity: delta,
    reference: "Manual", balanceAfter: material.stockQty, notes
  });
  return true;
}

// Hapus data induk hanya bila id-nya tidak dirujuk koleksi lain.
// Referensi yang menggantung akan membuat dokumen lama menunjuk data yang hilang,
// jadi penghapusan ditolak dan data dibiarkan utuh bila masih ada rujukan.
export function deleteEntity(data: StoreData, collection: string, entityId: string): boolean {
  // Material dirujuk batch, transaksi, BOM, work order, permintaan material, dan stok gudang.
  if (collection === "materials") {
    const referenced = data.stockBatches.some((item) => item.materialId === entityId)
      || data.stockTransactions.some((item) => item.materialId === entityId)
      || data.billOfMaterials.some((item) => item.lines.some((line) => line.materialId === entityId) || (item.scrapLines ?? []).some((line) => line.materialId === entityId))
      || data.workOrders.some((item) => item.materials.some((line) => line.materialId === entityId))
      || data.materialRequests.some((item) => item.lines.some((line) => line.materialId === entityId))
      || data.stockBalances.some((item) => item.itemType === "Material" && item.itemId === entityId)
      || data.stockMutations.some((item) => item.itemType === "Material" && item.itemId === entityId)
      || (data.transferOrders ?? []).some((item) => item.itemType === "Material" && item.itemId === entityId)
      || (data.stockReservations ?? []).some((item) => item.itemType === "Material" && item.itemId === entityId)
      || data.stockOpnames.some((item) => item.lines.some((line) => line.itemType === "Material" && line.itemId === entityId));
    if (referenced) return false;
    const index = data.materials.findIndex((item) => item.id === entityId);
    if (index < 0) return false;
    data.materials.splice(index, 1);
    return true;
  }
  // Vendor dirujuk material, purchase order, penugasan subkon, dan gudang subkon.
  if (collection === "vendors") {
    const referenced = data.materials.some((item) => item.vendorId === entityId)
      || data.purchaseOrders.some((item) => item.vendorId === entityId)
      || data.workOrders.some((item) => item.subcontract?.vendorId === entityId)
      || data.warehouses.some((item) => item.vendorId === entityId);
    if (referenced) return false;
    const index = data.vendors.findIndex((item) => item.id === entityId);
    if (index < 0) return false;
    data.vendors.splice(index, 1);
    return true;
  }
  // Customer dirujuk RFQ, quote, order, dan permintaan produk custom.
  if (collection === "customers") {
    const referenced = data.requestsForQuote.some((item) => item.customerId === entityId)
      || data.quotes.some((item) => item.customerId === entityId)
      || data.orders.some((item) => item.customerId === entityId)
      || data.customRequests.some((item) => item.customerId === entityId);
    if (referenced) return false;
    const index = data.customers.findIndex((item) => item.id === entityId);
    if (index < 0) return false;
    data.customers.splice(index, 1);
    return true;
  }
  // Produk dirujuk BOM, baris penjualan, work order, dan stok gudang.
  if (collection === "products") {
    const referenced = data.billOfMaterials.some((item) => item.productId === entityId || item.lines.some((line) => line.componentProductId === entityId))
      || data.requestsForQuote.some((item) => item.lines.some((line) => line.productId === entityId))
      || data.quotes.some((item) => item.lines.some((line) => line.productId === entityId))
      || data.orders.some((item) => item.lines.some((line) => line.productId === entityId))
      || data.invoices.some((item) => item.lines.some((line) => line.productId === entityId))
      || data.workOrders.some((item) => item.productId === entityId)
      || data.stockBalances.some((item) => item.itemType === "Product" && item.itemId === entityId)
      || data.stockMutations.some((item) => item.itemType === "Product" && item.itemId === entityId)
      || (data.transferOrders ?? []).some((item) => item.itemType === "Product" && item.itemId === entityId)
      || (data.stockReservations ?? []).some((item) => item.itemType === "Product" && item.itemId === entityId)
      || data.stockOpnames.some((item) => item.lines.some((line) => line.itemType === "Product" && line.itemId === entityId));
    if (referenced) return false;
    const index = data.products.findIndex((item) => item.id === entityId);
    if (index < 0) return false;
    data.products.splice(index, 1);
    return true;
  }
  return false;
}

// Posting stok bahan work order: batch tertua dikonsumsi lebih dulu (FIFO),
// biaya batch yang dikonsumsi dicatat untuk actual costing.
function postMaterialIssue(data: StoreData, workOrder: WorkOrder): void {
  const rawWarehouse = data.warehouses.find((item) => item.code === "WH-RAW");
  for (const need of workOrder.materials) {
    if (need.issuedQty >= need.requiredQty) continue;
    const material = data.materials.find((item) => item.id === need.materialId);
    if (!material) continue;
    const outstanding = need.requiredQty - need.issuedQty;
    need.consumedCost = (need.consumedCost ?? 0) + consumeBatches(data, material.id, outstanding);
    material.stockQty = Math.max(0, material.stockQty - outstanding);
    if (rawWarehouse) changeBalance(data, rawWarehouse.id, "Material", material.id, -outstanding);
    need.issuedQty = need.requiredQty;
    need.status = "Issued";
    data.stockTransactions.push({
      id: makeId("trx"), materialId: material.id, date: todayText(), type: "Issue", quantity: -outstanding,
      reference: workOrder.number, balanceAfter: material.stockQty, notes: "Pemakaian produksi " + workOrder.number
    });
  }
}

// Posting hasil produksi ke gudang tahap produknya.
function postProductionOutput(data: StoreData, workOrder: WorkOrder): void {
  const product = data.products.find((item) => item.id === workOrder.productId);
  const targetWarehouse = warehouseForLevel(data, product?.productLevel);
  if (product && targetWarehouse) {
    moveStock(data, "", targetWarehouse.id, "Product", product.id, workOrder.quantity, "Hasil produksi " + workOrder.number, workOrder.number);
  }
}

// Konsumsi komponen setengah jadi dari gudang tahap sebelumnya.
function postComponentIssue(data: StoreData, workOrder: WorkOrder): void {
  const bom = findBom(data, workOrder.productId);
  if (!bom) return;
  for (const line of bom.lines) {
    if (!line.componentProductId) continue;
    const component = data.products.find((item) => item.id === line.componentProductId);
    const source = warehouseForLevel(data, component?.productLevel);
    if (!component || !source) continue;
    const quantity = Math.ceil(materialNeed(line.quantity, line.wastePercent, workOrder.quantity));
    moveStock(data, source.id, "", "Product", component.id, quantity, "Konsumsi komponen " + workOrder.number, workOrder.number);
  }
}

// Ubah status work order dengan aksi Start, Complete, atau Cancel.
// Start memposting pengeluaran bahan (batch FIFO), Complete memposting hasil.
export function changeWorkOrderStatus(data: StoreData, workOrderId: string, action: string, actor = "Admin Demo"): boolean {
  const workOrder = data.workOrders.find((item) => item.id === workOrderId);
  if (!workOrder) return false;
  if (action === "Start") {
    postMaterialIssue(data, workOrder);
    postComponentIssue(data, workOrder);
    workOrder.status = "In Progress";
    workOrder.operations.forEach((operation) => { if (operation.status === "Not Started") { operation.status = "In Progress"; operation.startedAt = todayText(); } });
  } else if (action === "Complete") {
    if (workOrder.status !== "Completed") {
      postMaterialIssue(data, workOrder);
      if (workOrder.status !== "In Progress") postComponentIssue(data, workOrder);
      postProductionOutput(data, workOrder);
    }
    workOrder.status = "Completed";
    workOrder.costing = actualCosting(data, workOrder);
    workOrder.costing.status = "Confirmed";
    workOrder.operations.forEach((operation) => { operation.status = "Completed"; operation.endedAt = todayText(); });
    triggerNotification(data, "Work Order Completed", "Work order " + workOrder.number + " selesai");
  } else if (action === "Cancel") {
    workOrder.status = "Cancelled";
  } else {
    return false;
  }
  workOrder.logs.push("Aksi " + action + " dijalankan");
  recordAudit(data, actor, "WorkOrder", workOrder.id, action, workOrder.number + " menjadi " + workOrder.status);
  return true;
}

// Ubah status order dengan guard: Ready to Ship butuh detail pengiriman terisi.
export function changeOrderStatus(data: StoreData, orderId: string, nextStatus: string, actor = "Admin Demo"): boolean {
  const order = data.orders.find((item) => item.id === orderId);
  if (!order) return false;
  if (!canTransition("order", nextStatus)) return false;
  if (nextStatus === "Ready to Ship" && !order.shipment.courier && !order.shipment.trackingNumber) return false;
  order.status = nextStatus;
  order.logs.push("Status order menjadi " + nextStatus);
  recordAudit(data, actor, "SalesOrder", order.id, "ChangeStatus", order.number + " menjadi " + nextStatus);
  return true;
}
