// Test multi-level BOM, HPP tiga lapis, dan mutasi gudang.
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import { actualCosting, bomLocked, countComponentBoms, createTransfer, explodeBom, findBom, mutateStock, newBomVersion, processCostPerUnit, productHpp, receiveSubcontract, receiveTransfer, replaceComponent, scrapRecoveryPerUnit, setDefaultBom, shipTransfer, stockBalance } from "./multiBom";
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

test("komponen phantom selalu dipecah sampai bahan mentah", () => {
  const data = buildSeedData();
  const finalBom = findBom(data, "prd-6");
  assert.ok(finalBom);
  const baseline = explodeBom(data, finalBom as NonNullable<typeof finalBom>, 1).find((need) => need.materialId === "mat-1");
  // Produk phantom: pengelompokan logis berisi 2 kg kayu per unit, tidak distok.
  data.products.push({ id: "prd-phantom", name: "Kit Kayu Phantom", sku: "PH-001", category: "Kit", price: 0, leadTimeDays: 0, minimumOrder: 1, source: "Manufactured", description: "", materialNote: "", dimensions: "", weight: "", status: "Active" });
  data.billOfMaterials.push({ id: "bom-phantom", name: "BOM Kit Kayu Phantom v1", productId: "prd-phantom", version: "1.0", routingId: "rou-1", lines: [{ materialId: "mat-1", quantity: 2, unit: "kg", wastePercent: 0 }], isDefault: true, isPhantom: true, status: "Active", createdAt: "2026-12-03" });
  (finalBom as NonNullable<typeof finalBom>).lines.push({ materialId: "", componentProductId: "prd-phantom", quantity: 3, unit: "pcs", wastePercent: 0 });
  const needs = explodeBom(data, finalBom as NonNullable<typeof finalBom>, 1);
  const wood = needs.find((need) => need.materialId === "mat-1");
  assert.equal(wood?.quantity, (baseline?.quantity ?? 0) + 6);
  assert.equal(needs.some((need) => need.materialId === "prd-phantom"), false);
});

test("doNotExplode menghentikan ledakan di komponen stok utuh", () => {
  const data = buildSeedData();
  const finishingBom = findBom(data, "prd-5");
  assert.ok(finishingBom);
  const componentLine = (finishingBom as NonNullable<typeof finishingBom>).lines.find((line) => line.componentProductId === "prd-4");
  assert.ok(componentLine);
  (componentLine as NonNullable<typeof componentLine>).doNotExplode = true;
  const needs = explodeBom(data, finishingBom as NonNullable<typeof finishingBom>, 1);
  const rowBody = needs.find((need) => need.materialId === "prd-4");
  assert.equal(rowBody?.quantity, 1.02);
  assert.equal(needs.some((need) => need.materialId === "mat-1"), false);
  assert.ok(needs.some((need) => need.materialId === "mat-2"));
});

test("findBom memilih BOM default aktif", () => {
  const data = buildSeedData();
  const oldBom = data.billOfMaterials.find((item) => item.id === "bom-3");
  assert.ok(oldBom);
  (oldBom as NonNullable<typeof oldBom>).isDefault = false;
  data.billOfMaterials.push({ id: "bom-row-v2", name: "BOM Talenan Mentah (Row Body) v2", productId: "prd-4", version: "2.0", routingId: "rou-2", lines: [{ materialId: "mat-1", quantity: 7, unit: "kg", wastePercent: 5 }], isDefault: true, status: "Active", createdAt: "2026-12-03" });
  assert.equal(findBom(data, "prd-4")?.id, "bom-row-v2");
  const versionTwo = data.billOfMaterials.find((item) => item.id === "bom-row-v2");
  assert.ok(versionTwo);
  (versionTwo as NonNullable<typeof versionTwo>).status = "Inactive";
  assert.equal(findBom(data, "prd-4")?.id, "bom-3");
});

test("versi baru BOM menaikkan nomor versi dan memindahkan default", () => {
  const data = buildSeedData();
  const created = newBomVersion(data, "bom-3", "Admin Demo");
  assert.ok(created);
  assert.equal(created?.version, "2.0");
  assert.equal(created?.isDefault, true);
  assert.equal(data.billOfMaterials.find((item) => item.id === "bom-3")?.isDefault, false);
  assert.equal(findBom(data, "prd-4")?.id, created?.id);
  assert.ok((data.auditEntries ?? []).some((entry) => entry.entityId === created?.id && entry.action === "New Version"));
});

test("BOM terkunci bila produknya sudah dipakai work order", () => {
  const data = buildSeedData();
  assert.equal(bomLocked(data, "bom-1"), true);
  assert.equal(bomLocked(data, "bom-3"), false);
});

test("alat update mengganti komponen di semua BOM aktif dengan audit", () => {
  const data = buildSeedData();
  const changed = replaceComponent(data, "mat-3", "mat-4", "Admin Demo");
  assert.ok(changed >= 3);
  const stillOld = data.billOfMaterials.filter((bom) => bom.status === "Active" && bom.lines.some((line) => line.materialId === "mat-3"));
  assert.equal(stillOld.length, 0);
  assert.ok((data.auditEntries ?? []).filter((entry) => entry.action === "Replace Component").length >= 3);
});

test("pemulihan scrap mengurangi HPP per unit", () => {
  const data = buildSeedData();
  const before = productHpp(data, "prd-4", 0);
  const rowBom = findBom(data, "prd-4");
  assert.ok(rowBom);
  (rowBom as NonNullable<typeof rowBom>).scrapLines = [{ materialId: "mat-1", quantity: 1, recoveryRatePercent: 50 }];
  assert.equal(scrapRecoveryPerUnit(data, "prd-4"), 7500);
  const after = productHpp(data, "prd-4", 0);
  assert.equal(after.scrapRecovery, 7500);
  assert.equal(after.totalCost, before.totalCost - 7500);
});

test("biaya proses memakai tarif per jam work center dengan fallback tarif lama", () => {
  const data = buildSeedData();
  // Semua work center seed bertarif 60000 per jam, setara 1000 per menit.
  const baseline = processCostPerUnit(data, "prd-4");
  const sawmill = (data.workCenters ?? []).find((item) => item.name === "Sawmill");
  assert.ok(sawmill);
  (sawmill as NonNullable<typeof sawmill>).hourlyRate = 120000;
  const doubled = processCostPerUnit(data, "prd-4");
  assert.ok(doubled > baseline);
  (sawmill as NonNullable<typeof sawmill>).hourlyRate = undefined;
  assert.equal(processCostPerUnit(data, "prd-4"), baseline);
});

test("setDefaultBom memindahkan default ke BOM aktif pilihan", () => {
  const data = buildSeedData();
  const firstVersion = findBom(data, "prd-4");
  assert.ok(firstVersion);
  const secondVersion = newBomVersion(data, (firstVersion as NonNullable<typeof firstVersion>).id, "Admin Demo");
  assert.ok(secondVersion);
  // Versi baru menjadi default; kembalikan default ke versi pertama.
  assert.equal(setDefaultBom(data, (firstVersion as NonNullable<typeof firstVersion>).id, "Admin Demo"), true);
  assert.equal(findBom(data, "prd-4")?.id, (firstVersion as NonNullable<typeof firstVersion>).id);
  assert.equal((secondVersion as NonNullable<typeof secondVersion>).isDefault, false);
  // BOM tidak aktif tidak bisa dijadikan default.
  (secondVersion as NonNullable<typeof secondVersion>).status = "Inactive";
  assert.equal(setDefaultBom(data, (secondVersion as NonNullable<typeof secondVersion>).id, "Admin Demo"), false);
});

test("countComponentBoms menghitung BOM aktif yang memakai komponen", () => {
  const data = buildSeedData();
  const count = countComponentBoms(data, "mat-3");
  assert.ok(count >= 3);
  assert.equal(count, replaceComponent(data, "mat-3", "mat-2", "Admin Demo"));
  assert.equal(countComponentBoms(data, "mat-3"), 0);
});

test("penerimaan transfer masuk ke bin tujuan bila diisi", () => {
  const data = buildSeedData();
  const transfer = createTransfer(data, { fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-1", quantity: 20, toBinCode: "R1" }, "Admin Demo");
  assert.equal(shipTransfer(data, transfer.id, "Admin Demo"), true);
  assert.equal(receiveTransfer(data, transfer.id, 20, "Admin Demo"), true);
  assert.equal(stockBalance(data, "wh-2", "Material", "mat-1", "R1"), 20);
  assert.equal(stockBalance(data, "wh-2", "Material", "mat-1", "A1"), 0);
});
