// Test perencanaan MRP berjenjang, kebutuhan bersih, kapasitas, warehouse tahap.
import assert from "node:assert/strict";
import test from "node:test";
import { confirmSubconReceipt, consumeBatches, inTransitQuantity, moveStock, releaseToVendor, stockBalance, subkonWarehouse, threeWayMatch, warehouseForLevel } from "./multiBom";
import { netRequirements, planChildOrders, workCenterLoads } from "./planning";
import { buildSeedData } from "./seedData";
import type { PurchaseOrder, WorkOrder } from "@/types/models";

// Bangun work order uji sederhana untuk satu produk.
function makeWorkOrder(productId: string, quantity: number): WorkOrder {
  return {
    id: "wo-plan", number: "WO-PLAN", orderId: "", productId, quantity, priority: "Normal",
    plannedDate: "", operations: [], materials: [],
    costing: { materialCost: 0, laborCost: 0, overheadCost: 0, totalCost: 0, status: "Open" },
    status: "Ready to Process", createdBy: "Test", createdAt: "", logs: []
  };
}

test("kebutuhan bersih mengurangi stok tersedia dan dalam perjalanan", () => {
  const data = buildSeedData();
  // Finishing prd-5 stok 10 di Gudang Finishing; final butuh 1 finishing per unit.
  const needs = netRequirements(data, "prd-6", 20);
  const finishing = needs.find((need) => need.productId === "prd-5");
  assert.ok(finishing);
  assert.equal(finishing?.grossQty, 20);
  assert.equal(finishing?.availableQty, 10);
  assert.equal(finishing?.netQty, 10);
});

test("MRP berjenjang membuat work order anak untuk komponen yang kurang", () => {
  const data = buildSeedData();
  const parent = makeWorkOrder("prd-6", 20);
  data.workOrders.push(parent);
  const children = planChildOrders(data, parent);
  assert.ok(children.length >= 1);
  const finishingChild = children.find((child) => child.productId === "prd-5");
  assert.ok(finishingChild);
  assert.equal(finishingChild?.parentWorkOrderId, "wo-plan");
  assert.equal(finishingChild?.quantity, 10);
});

test("tidak ada work order anak bila stok komponen cukup", () => {
  const data = buildSeedData();
  const parent = makeWorkOrder("prd-6", 5);
  data.workOrders.push(parent);
  const children = planChildOrders(data, parent);
  assert.equal(children.length, 0);
});

test("beban work center dihitung dari routing work order terbuka", () => {
  const data = buildSeedData();
  const loads = workCenterLoads(data);
  const sawmill = loads.find((load) => load.workCenter === "Sawmill");
  assert.ok(sawmill);
  assert.ok((sawmill?.loadMinutes ?? 0) > 0);
  assert.equal(sawmill?.dailyMinutes, 480);
});

test("konsumsi batch FIFO memakai batch tertua dan biaya batchnya", () => {
  const data = buildSeedData();
  data.stockBatches.push({ id: "bat-old", materialId: "mat-2", batchType: "Purchase", sourcePo: "PO-OLD", receivedDate: "2026-11-01", quantity: 10, remainingQty: 10, costPerUnit: 80000, status: "received", batchNo: "BAT-OLD", reservedQty: 0, purchaseDate: "2026-10-30" });
  data.stockBatches.push({ id: "bat-new", materialId: "mat-2", batchType: "Purchase", sourcePo: "PO-NEW", receivedDate: "2026-12-01", quantity: 10, remainingQty: 10, costPerUnit: 90000, status: "received", batchNo: "BAT-NEW", reservedQty: 0, purchaseDate: "2026-11-28" });
  const cost = consumeBatches(data, "mat-2", 12);
  assert.equal(cost, 10 * 80000 + 2 * 90000);
  assert.equal(data.stockBatches.find((item) => item.id === "bat-old")?.remainingQty, 0);
  assert.equal(data.stockBatches.find((item) => item.id === "bat-new")?.remainingQty, 8);
});

test("gudang tahap per level dan lokasi subkon terbentuk per vendor", () => {
  const data = buildSeedData();
  assert.equal(warehouseForLevel(data, "Row Body")?.code, "WH-ROW");
  assert.equal(warehouseForLevel(data, "Finishing")?.code, "WH-FNS");
  assert.equal(warehouseForLevel(data, "Final")?.code, "WH-FIN");
  const location = subkonWarehouse(data, "ven-4");
  assert.equal(location.kind, "Subkon");
  assert.ok(location.name.includes("PT Subkon Presisi"));
  assert.equal(subkonWarehouse(data, "ven-4").id, location.id);
});

test("release to vendor memindahkan stok ke lokasi subkon dengan dokumen mutasi", () => {
  const data = buildSeedData();
  const po: PurchaseOrder = {
    id: "po-rel", number: "PO-REL", vendorId: "ven-4", poDate: "", expectedDeliveryDate: "", currency: "IDR",
    taxRatePercent: 0, lines: [{ type: "WO", itemName: "Talenan Finishing", description: "", workOrderRef: "WO-PLAN", quantity: 5, unitPrice: 2000 }],
    receipts: [], poType: "Subkon", sentItemName: "Talenan Finishing", sentQuantity: 5, returnedQuantity: 0,
    serviceCostPerUnit: 2000, vendorStatus: "Ready to Release", released: false, notes: "", paymentStatus: "Unpaid", status: "Issued", createdAt: "", logs: []
  };
  data.purchaseOrders.push(po);
  assert.equal(releaseToVendor(data, "po-rel", ""), false);
  assert.equal(releaseToVendor(data, "po-rel", "att-1"), true);
  const location = subkonWarehouse(data, "ven-4");
  // Sesudah release: stok asal berkurang, kiriman dalam perjalanan, belum masuk subkon.
  assert.equal(stockBalance(data, "wh-4", "Product", "prd-5"), 5);
  assert.equal(stockBalance(data, location.id, "Product", "prd-5"), 0);
  assert.equal(inTransitQuantity(data, location.id, "Product", "prd-5"), 5);
  assert.ok(data.stockMutations.some((item) => item.sourceDocument === "PO-REL" && item.kind === "Transfer Out"));
  // Vendor mengonfirmasi penerimaan: stok masuk lokasi Di Subkon.
  assert.equal(confirmSubconReceipt(data, "po-rel"), true);
  assert.equal(stockBalance(data, location.id, "Product", "prd-5"), 5);
  assert.equal(inTransitQuantity(data, location.id, "Product", "prd-5"), 0);
});

test("mutasi stok mencatat dokumen sumber", () => {
  const data = buildSeedData();
  moveStock(data, "wh-2", "wh-4", "Product", "prd-4", 3, "Pindah tahap", "WO-0001");
  const mutation = data.stockMutations[data.stockMutations.length - 1];
  assert.equal(mutation.sourceDocument, "WO-0001");
  assert.equal(stockBalance(data, "wh-2", "Product", "prd-4"), 22);
});

test("3-ways match mismatch bila invoice vendor belum ada", () => {
  const data = buildSeedData();
  const result = threeWayMatch(data, "po-1");
  assert.equal(result.status, "Mismatch");
  assert.ok(result.detail.includes("Invoice vendor"));
});

test("kebutuhan bersih memecah komponen phantom ke komponen di bawahnya", () => {
  const data = buildSeedData();
  // Phantom berisi 1 row body per unit; final memakai phantom, bukan row body langsung.
  data.products.push({ id: "prd-phantom", name: "Kit Row Body Phantom", sku: "PH-002", category: "Kit", price: 0, leadTimeDays: 0, minimumOrder: 1, source: "Manufactured", description: "", materialNote: "", dimensions: "", weight: "", status: "Active" });
  data.billOfMaterials.push({ id: "bom-phantom", name: "BOM Kit Row Body Phantom v1", productId: "prd-phantom", version: "1.0", routingId: "rou-1", lines: [{ materialId: "", componentProductId: "prd-4", quantity: 1, unit: "pcs", wastePercent: 0 }], isDefault: true, isPhantom: true, status: "Active", createdAt: "2026-12-03" });
  const finishingBom = data.billOfMaterials.find((item) => item.id === "bom-4");
  assert.ok(finishingBom);
  (finishingBom as NonNullable<typeof finishingBom>).lines[0] = { materialId: "", componentProductId: "prd-phantom", quantity: 1, unit: "pcs", wastePercent: 0 };
  const needs = netRequirements(data, "prd-5", 30);
  assert.equal(needs.some((need) => need.productId === "prd-phantom"), false);
  const rowBody = needs.find((need) => need.productId === "prd-4");
  assert.ok(rowBody);
  assert.equal(rowBody?.grossQty, 30);
  assert.equal(rowBody?.netQty, 5);
});

test("tidak ada work order anak untuk komponen phantom", () => {
  const data = buildSeedData();
  data.products.push({ id: "prd-phantom", name: "Kit Row Body Phantom", sku: "PH-002", category: "Kit", price: 0, leadTimeDays: 0, minimumOrder: 1, source: "Manufactured", description: "", materialNote: "", dimensions: "", weight: "", status: "Active" });
  data.billOfMaterials.push({ id: "bom-phantom", name: "BOM Kit Row Body Phantom v1", productId: "prd-phantom", version: "1.0", routingId: "rou-1", lines: [{ materialId: "", componentProductId: "prd-4", quantity: 1, unit: "pcs", wastePercent: 0 }], isDefault: true, isPhantom: true, status: "Active", createdAt: "2026-12-03" });
  const finishingBom = data.billOfMaterials.find((item) => item.id === "bom-4");
  assert.ok(finishingBom);
  (finishingBom as NonNullable<typeof finishingBom>).lines[0] = { materialId: "", componentProductId: "prd-phantom", quantity: 1, unit: "pcs", wastePercent: 0 };
  const parent = makeWorkOrder("prd-5", 30);
  data.workOrders.push(parent);
  const children = planChildOrders(data, parent);
  assert.equal(children.some((child) => child.productId === "prd-phantom"), false);
  assert.ok(children.some((child) => child.productId === "prd-4"));
});
