// Test multi-level BOM, HPP tiga lapis, dan mutasi gudang.
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import { actualCosting, explodeBom, findBom, mutateStock, productHpp, receiveSubcontract, stockBalance } from "./multiBom";
import type { PurchaseOrder, WorkOrder } from "@/types/models";

test("ledakan BOM tiga lapis sampai bahan mentah", () => {
  const data = buildSeedData();
  const finalBom = findBom(data, "prd-6");
  assert.ok(finalBom);
  const needs = explodeBom(data, finalBom as NonNullable<typeof finalBom>, 10);
  const steel = needs.find((need) => need.materialId === "mat-1");
  const bolt = needs.find((need) => need.materialId === "mat-3");
  const paint = needs.find((need) => need.materialId === "mat-2");
  assert.ok(steel && steel.quantity > 0);
  assert.ok(bolt && bolt.quantity > 0);
  assert.ok(paint && paint.quantity > 0);
});

test("HPP tiga lapis: final lebih besar dari finishing, finishing lebih besar dari row body", () => {
  const data = buildSeedData();
  const rowBody = productHpp(data, "prd-4", 0);
  const finishing = productHpp(data, "prd-5", 0);
  const final = productHpp(data, "prd-6", 0);
  assert.ok(rowBody.totalCost > 0);
  assert.ok(finishing.materialCost >= rowBody.materialCost);
  assert.ok(final.totalCost > finishing.totalCost);
  assert.equal(final.totalCost, final.materialCost + final.processCost + final.subcontractCost + final.overheadCost);
});

test("HPP memasukkan biaya subkon", () => {
  const data = buildSeedData();
  const withSubkon = productHpp(data, "prd-5", 20000);
  const withoutSubkon = productHpp(data, "prd-5", 0);
  assert.ok(withSubkon.totalCost > withoutSubkon.totalCost);
  assert.equal(withSubkon.subcontractCost, 20000);
});

test("mutasi stok antar gudang memindahkan saldo", () => {
  const data = buildSeedData();
  const before = stockBalance(data, "wh-1", "Material", "mat-1");
  const ok = mutateStock(data, "wh-1", "wh-2", "Material", "mat-1", 50, "Pindah untuk finishing");
  assert.equal(ok, true);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), before - 50);
  assert.equal(stockBalance(data, "wh-2", "Material", "mat-1"), 50);
  assert.equal(data.stockMutations.length > 0, true);
});

test("mutasi gagal bila stok sumber kurang", () => {
  const data = buildSeedData();
  const ok = mutateStock(data, "wh-3", "wh-1", "Material", "mat-1", 999999, "Tidak cukup");
  assert.equal(ok, false);
});

test("ledakan 1 unit final mempertahankan pecahan, tidak membengkak", () => {
  const data = buildSeedData();
  const finalBom = findBom(data, "prd-6");
  assert.ok(finalBom);
  const needs = explodeBom(data, finalBom as NonNullable<typeof finalBom>, 1);
  const wood = needs.find((need) => need.materialId === "mat-1");
  assert.equal(wood?.quantity, 6.426);
});

test("actualCosting menggulung material, proses, subkon, dan overhead", () => {
  const data = buildSeedData();
  const workOrder: WorkOrder = {
    id: "wo-test", number: "WO-TEST", orderId: "", productId: "prd-6", quantity: 10, priority: "Normal",
    plannedDate: "", operations: [], materials: [],
    costing: { materialCost: 0, laborCost: 0, overheadCost: 0, totalCost: 0, status: "Open" },
    subcontract: { vendorId: "ven-4", operationName: "Amplas 3M", sentQuantity: 10, returnedQuantity: 0, serviceCostPerUnit: 25000, status: "Sent" },
    status: "In Progress", createdBy: "Test", createdAt: "", logs: []
  };
  const costing = actualCosting(data, workOrder);
  const perUnit = productHpp(data, "prd-6", 25000);
  assert.equal(costing.materialCost, perUnit.materialCost * 10);
  assert.equal(costing.laborCost, perUnit.processCost * 10);
  assert.equal(costing.subcontractCost, 250000);
  assert.equal(costing.totalCost, costing.materialCost + costing.laborCost + (costing.subcontractCost ?? 0) + costing.overheadCost);
  assert.equal(costing.costPerUnit, Math.round(costing.totalCost / 10));
});

test("penerimaan subkon mengupdate returnedQuantity di work order", () => {
  const data = buildSeedData();
  const workOrder: WorkOrder = {
    id: "wo-test", number: "WO-TEST", orderId: "", productId: "prd-5", quantity: 10, priority: "Normal",
    plannedDate: "", operations: [], materials: [],
    costing: { materialCost: 0, laborCost: 0, overheadCost: 0, totalCost: 0, status: "Open" },
    subcontract: { vendorId: "ven-4", operationName: "Amplas 3M", sentQuantity: 10, returnedQuantity: 0, serviceCostPerUnit: 25000, status: "Sent" },
    status: "In Progress", createdBy: "Test", createdAt: "", logs: []
  };
  data.workOrders.push(workOrder);
  const po: PurchaseOrder = {
    id: "po-test", number: "PO-TEST", vendorId: "ven-4", poDate: "", expectedDeliveryDate: "", currency: "IDR",
    taxRatePercent: 0, lines: [{ type: "Subkon", itemName: "Talenan Finishing", description: "", workOrderRef: "WO-TEST", quantity: 10, unitPrice: 25000 }],
    receipts: [], poType: "Subkon", sentItemName: "Talenan Finishing", sentQuantity: 10, returnedQuantity: 0,
    serviceCostPerUnit: 25000, vendorStatus: "Sent", notes: "", paymentStatus: "Unpaid", status: "Issued", createdAt: "", logs: []
  };
  data.purchaseOrders.push(po);
  assert.equal(receiveSubcontract(data, "po-test", 8, 2, "Permukaan kasar"), true);
  assert.equal(workOrder.subcontract?.returnedQuantity, 8);
  assert.equal(workOrder.subcontract?.status, "Partially Returned");
});
