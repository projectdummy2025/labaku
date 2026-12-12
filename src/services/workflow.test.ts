// Test alur bisnis ujung ke ujung memakai runner bawaan Node.
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import { adjustStock, approveQuote, approveRfq, canTransition, changeWorkOrderStatus, confirmOrder, createMaterialRequest, createOrderInvoice, deleteEntity, verifyPayment } from "./workflow";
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

test("Adjust Stock mengubah stok material dan saldo Gudang Bahan dengan selisih yang sama", () => {
  const data = buildSeedData();
  const material = data.materials.find((item) => item.id === "mat-1");
  assert.equal(material?.stockQty, 500);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 500);
  assert.equal(adjustStock(data, "mat-1", 20, "Tambah stok"), true);
  assert.equal(material?.stockQty, 520);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 520);
  assert.equal(adjustStock(data, "mat-1", -600, "Kurangi stok"), true);
  assert.equal(material?.stockQty, 0);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 0);
  assert.equal(adjustStock(data, "mat-9", 10, "Tidak ada"), false);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-9"), 0);
});

test("Material Request memakai stok tersedia sesudah reservasi, sama dengan MRP", () => {
  const data = buildSeedData();
  // Fisik kayu 500, tetapi 400 sedang direservasi, jadi tersedia hanya 100.
  data.stockReservations = [{ id: "res-1", warehouseId: "wh-1", itemType: "Material", itemId: "mat-1", quantity: 400, status: "Reserved", createdAt: "2026-12-04" }];
  const workOrder = data.workOrders.find((item) => item.id === "wo-1");
  assert.ok(workOrder);
  const request = createMaterialRequest(data, workOrder);
  // Kebutuhan kayu 168: terpenuhi 100, kurang 68, status sebagian tersedia.
  assert.equal(request.lines[0].fulfillableQty, 100);
  assert.equal(request.lines[0].shortageQty, 68);
  assert.equal(request.lines[0].status, "Not Started");
  assert.equal(request.status, "New Request");
  assert.equal(request.lines[0].lineType, "BOM");
  // Material lain tanpa reservasi tetap terpenuhi penuh.
  assert.equal(request.lines[1].fulfillableQty, 11);
  assert.equal(request.lines[2].fulfillableQty, 320);
});

test("Hapus data induk ditolak bila masih dirujuk, berhasil bila tidak dirujuk", () => {
  const data = buildSeedData();
  // Yang masih dirujuk dokumen atau stok lain tidak boleh terhapus.
  assert.equal(deleteEntity(data, "materials", "mat-1"), false);
  assert.ok(data.materials.some((item) => item.id === "mat-1"));
  assert.equal(deleteEntity(data, "vendors", "ven-1"), false);
  assert.ok(data.vendors.some((item) => item.id === "ven-1"));
  assert.equal(deleteEntity(data, "customers", "cus-1"), false);
  assert.ok(data.customers.some((item) => item.id === "cus-1"));
  assert.equal(deleteEntity(data, "products", "prd-1"), false);
  assert.ok(data.products.some((item) => item.id === "prd-1"));
  // Yang tidak dirujuk koleksi mana pun berhasil terhapus.
  assert.equal(deleteEntity(data, "vendors", "ven-4"), true);
  assert.equal(data.vendors.some((item) => item.id === "ven-4"), false);
  assert.equal(deleteEntity(data, "products", "prd-3"), true);
  assert.equal(data.products.some((item) => item.id === "prd-3"), false);
  // Material tidak pernah dihapus fisik, walau tidak dirujuk sekalipun.
  // Penonaktifan dilakukan lewat status Inactive (lihat materialRules).
  data.materials.push({ id: "mat-x", name: "Material Uji", code: "MAT-X", unit: "pcs", vendorId: "", price: 0, stockQty: 0, lowStockThreshold: 0, abcClass: "C", description: "", status: "Active", categoryId: "cat-1", materialType: "raw" });
  assert.equal(deleteEntity(data, "materials", "mat-x"), false);
  assert.ok(data.materials.some((item) => item.id === "mat-x"));
  assert.equal(deleteEntity(data, "materialCategories", "cat-1"), false);
  assert.equal(deleteEntity(data, "unitOfMeasures", "uom-1"), false);
  data.customers.push({ id: "cus-x", name: "Customer Uji", email: "", phone: "", country: "", address: "", tag: "", identifierType: "", identifierNumber: "", screeningStatus: "Not Screened", persons: [], status: "Active" });
  assert.equal(deleteEntity(data, "customers", "cus-x"), true);
  assert.equal(data.customers.some((item) => item.id === "cus-x"), false);
  // Koleksi tidak dikenal dan id tidak ada tetap ditolak tanpa mengubah data.
  assert.equal(deleteEntity(data, "warehouses", "wh-1"), false);
  assert.equal(deleteEntity(data, "materials", "mat-9"), false);
});
