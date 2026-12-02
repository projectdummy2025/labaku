// Test alur bisnis ujung ke ujung memakai runner bawaan Node.
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import { approveQuote, approveRfq, canTransition, changeWorkOrderStatus, confirmOrder, createOrderInvoice, verifyPayment } from "./workflow";
import { stockBalance } from "./multiBom";

test("RFQ Approved membuat Quote", () => {
  const data = buildSeedData();
  const quote = approveRfq(data, "rfq-2");
  assert.ok(quote);
  assert.equal(quote?.rfqId, "rfq-2");
  assert.equal(data.requestsForQuote.find((item) => item.id === "rfq-2")?.processingStatus, "Quote Created");
});

test("Quote Approved membuat Order", () => {
  const data = buildSeedData();
  const quote = approveRfq(data, "rfq-2");
  const order = approveQuote(data, quote?.id ?? "");
  assert.ok(order);
  assert.equal(order?.customerId, "cus-2");
});

test("Order Confirmed membuat Work Order dan Material Request dari BOM", () => {
  const data = buildSeedData();
  data.orders[0].status = "Not Started";
  const created = confirmOrder(data, "ord-1");
  assert.equal(created.length, 1);
  assert.equal(created[0].materials.length, 3);
  const request = data.materialRequests.find((item) => item.workOrderId === created[0].id);
  assert.ok(request);
  assert.equal(request?.lines[0].requestedQty, 168);
});

test("Invoice DP dan verifikasi pembayaran menjadi Paid", () => {
  const data = buildSeedData();
  const invoice = createOrderInvoice(data, "ord-1", "Down Payment");
  assert.ok(invoice);
  assert.equal(invoice?.type, "Down Payment");
  assert.equal(verifyPayment(data, invoice?.id ?? ""), true);
  assert.equal(invoice?.status, "Paid");
});

test("canTransition hanya menerima kosakata status dokumen", () => {
  assert.equal(canTransition("order", "Confirmed"), true);
  assert.equal(canTransition("order", "Terbang"), false);
});

test("Quote Approved otomatis membuat Invoice Down Payment berbasis Total", () => {
  const data = buildSeedData();
  const quote = approveRfq(data, "rfq-2");
  const order = approveQuote(data, quote?.id ?? "");
  assert.ok(order);
  const invoice = data.invoices.find((item) => item.orderId === order?.id && item.type === "Down Payment");
  assert.ok(invoice);
  // Baris: 5 x 1.250.000 = 6.250.000; pajak 11% = 687.500; Total 6.937.500; DP 50% = 3.468.750.
  assert.equal(invoice?.lines[0].unitPrice, 3468750);
});

test("Invoice DP tidak dobel dan pelunasan melengkapi Total", () => {
  const data = buildSeedData();
  const downPayment = createOrderInvoice(data, "ord-1", "Down Payment");
  const again = createOrderInvoice(data, "ord-1", "Down Payment");
  assert.equal(again?.id, downPayment?.id);
  // Pelunasan terblokir selama DP belum Paid, lalu bisa dibuat sesudah verifikasi.
  assert.equal(createOrderInvoice(data, "ord-1", "Remaining Payment"), null);
  assert.equal(verifyPayment(data, downPayment?.id ?? ""), true);
  const remaining = createOrderInvoice(data, "ord-1", "Remaining Payment");
  // Total ord-1: subtotal 14.250.000 + pajak 1.567.500 = 15.817.500.
  assert.equal((downPayment?.lines[0].unitPrice ?? 0) + (remaining?.lines[0].unitPrice ?? 0), 15817500);
});

test("Work Order Complete memposting stok bahan keluar dan hasil masuk gudang", () => {
  const data = buildSeedData();
  const woodBefore = data.materials.find((item) => item.id === "mat-1")?.stockQty ?? 0;
  const finishedBefore = stockBalance(data, "wh-3", "Product", "prd-1");
  assert.equal(changeWorkOrderStatus(data, "wo-1", "Complete"), true);
  assert.equal(data.materials.find((item) => item.id === "mat-1")?.stockQty, woodBefore - 168);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), woodBefore - 168);
  assert.equal(stockBalance(data, "wh-3", "Product", "prd-1"), finishedBefore + 20);
  const workOrder = data.workOrders.find((item) => item.id === "wo-1");
  assert.equal(workOrder?.materials[0].issuedQty, 168);
  assert.ok(data.stockTransactions.some((item) => item.type === "Issue" && item.reference === "WO-0001"));
  assert.ok(data.stockMutations.some((item) => item.itemId === "prd-1" && item.toWarehouseId === "wh-3"));
});

test("Work Order Complete menghitung actual costing dari ledakan BOM", () => {
  const data = buildSeedData();
  data.orders[0].status = "Not Started";
  const created = confirmOrder(data, "ord-1");
  assert.equal(changeWorkOrderStatus(data, created[0].id, "Complete"), true);
  const costing = created[0].costing;
  // Material dari biaya batch FIFO: kayu 168x14.500 + finishing 11x85.000 + aksesoris 320x1.100 = 3.723.000.
  assert.equal(costing.materialCost, 3723000);
  assert.equal(costing.laborCost, 190000 * 20);
  assert.equal(costing.totalCost, costing.materialCost + costing.laborCost + (costing.subcontractCost ?? 0) + costing.overheadCost);
  assert.equal(costing.costPerUnit, Math.round(costing.totalCost / 20));
  assert.equal(costing.status, "Confirmed");
});
