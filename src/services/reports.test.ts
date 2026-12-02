// Test laporan Analytics dari dokumen sumber dan pembuat PDF.
import assert from "node:assert/strict";
import test from "node:test";
import { buildPdf } from "./pdf";
import { financialReport, inventoryReport, procurementReport, salesFunnel, workOrderReport } from "./reports";
import { buildSeedData } from "./seedData";

test("financial report menjumlahkan order dan invoice seed", () => {
  const data = buildSeedData();
  const rows = financialReport(data, { fromDate: "", toDate: "" });
  const orderRow = rows.find((row) => row.label === "Nilai Order");
  // Order seed: subtotal 14.250.000 + pajak 11% = 15.817.500.
  assert.equal(orderRow?.value, 15817500);
  assert.deepEqual(orderRow?.documents, ["ORD-0001"]);
});

test("financial report menghormati filter periode", () => {
  const data = buildSeedData();
  const rows = financialReport(data, { fromDate: "2027-01-01", toDate: "" });
  assert.equal(rows[0].value, 0);
});

test("inventory report memecah nilai per gudang tahap", () => {
  const data = buildSeedData();
  const rows = inventoryReport(data);
  assert.equal(rows.length, data.warehouses.length);
  assert.ok(rows.every((row) => row.value >= 0));
  assert.ok(rows.some((row) => row.label === "Gudang Row Body"));
});

test("sales funnel menghitung conversion rate", () => {
  const data = buildSeedData();
  const rows = salesFunnel(data, { fromDate: "", toDate: "" });
  const rate = rows.find((row) => row.label === "Conversion Rate %");
  assert.equal(rate?.value, 100);
});

test("work order report mengelompokkan status", () => {
  const data = buildSeedData();
  const rows = workOrderReport(data, { fromDate: "", toDate: "" });
  const ready = rows.find((row) => row.label === "Ready to Process");
  assert.equal(ready?.value, 1);
});

test("procurement report menghitung PO terbuka", () => {
  const data = buildSeedData();
  const rows = procurementReport(data, { fromDate: "", toDate: "" });
  // PO seed berstatus Paid, jadi nilai terbuka nol.
  assert.equal(rows[0].value, 0);
});

test("pembuat PDF menghasilkan berkas PDF yang sah", () => {
  const pdf = buildPdf("Quote QUO-0001", ["Baris satu", "Total Rp 1.000"]);
  assert.ok(pdf.toString("utf8", 0, 8).startsWith("%PDF-1.4"));
  assert.ok(pdf.toString("utf8").includes("%%EOF"));
});
