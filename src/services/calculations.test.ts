// Test perhitungan bisnis inti memakai runner bawaan Node.
import assert from "node:assert/strict";
import test from "node:test";
import { availabilityStatus, estimatedDuration, forecastedCogs, fulfillableSplit, lineSubtotal, materialNeed, requestHeaderStatus, salesSummary } from "./calculations";
import type { BillOfMaterials, Material, Routing, SalesLine } from "@/types/models";

// Baris contoh untuk test penjualan.
const sampleLine: SalesLine = { productId: "p1", productName: "Contoh", quantity: 10, unitPrice: 100000, discountPercent: 10, notes: "" };

test("lineSubtotal mengurangi diskon", () => {
  assert.equal(lineSubtotal(sampleLine), 900000);
});

test("salesSummary menghitung pajak dan total", () => {
  const summary = salesSummary([sampleLine], 11);
  assert.equal(summary.subtotal, 900000);
  assert.equal(summary.tax, 99000);
  assert.equal(summary.total, 999000);
});

test("materialNeed memasukkan waste dan membulatkan ke atas", () => {
  assert.equal(materialNeed(8, 5, 20), 168);
  assert.equal(materialNeed(0.5, 10, 20), 11);
});

test("materialNeed mempertahankan pecahan untuk perhitungan biaya", () => {
  assert.equal(materialNeed(1, 2, 1), 1.02);
  assert.equal(materialNeed(6, 5, 1.02), 6.426);
});

test("availabilityStatus sesuai stok", () => {
  assert.equal(availabilityStatus(10, 20), "Available");
  assert.equal(availabilityStatus(10, 5), "Partially Available");
  assert.equal(availabilityStatus(10, 0), "Not Available");
});

test("fulfillableSplit membagi stok dan kekurangan", () => {
  assert.deepEqual(fulfillableSplit(100, 30), { fulfillableQty: 30, shortageQty: 70 });
  assert.deepEqual(fulfillableSplit(10, 50), { fulfillableQty: 10, shortageQty: 0 });
});

test("requestHeaderStatus merangkum status baris", () => {
  assert.equal(requestHeaderStatus(["Available", "Available"]), "Fulfilled");
  assert.equal(requestHeaderStatus(["Available", "Not Available"]), "Partially Fulfilled");
  assert.equal(requestHeaderStatus(["Not Available"]), "Pending");
});

test("forecastedCogs menjumlah material BOM", () => {
  const materials: Material[] = [{ id: "m1", name: "Baja", code: "M1", unit: "kg", vendorId: "", price: 10000, stockQty: 0, lowStockThreshold: 0, abcClass: "A", description: "", status: "Active" }];
  const bom: BillOfMaterials = { id: "b1", name: "BOM", productId: "p1", version: "1", routingId: "", lines: [{ materialId: "m1", quantity: 2, unit: "kg", wastePercent: 50 }], status: "Active", createdAt: "" };
  assert.equal(forecastedCogs(bom, materials), 30000);
});

test("estimatedDuration menjumlah setup dan run", () => {
  const routing: Routing = { id: "r1", name: "R", description: "", operations: [{ name: "Potong", workCenter: "Cutting", setupMinutes: 10, runMinutes: 5 }], status: "Active", createdAt: "" };
  assert.equal(estimatedDuration(routing, 4), 30);
});
