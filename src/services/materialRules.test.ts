// Test aturan integritas ERD ruang lingkup Material.
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import { stockBalance } from "./multiBom";
import {
  batchDatesValid, batchNumberTaken, cancelOpname, deactivateMaster,
  deleteBatch, disposeBatch, opnameResult, opnameVariance, recordActivity
} from "./materialRules";

test("Seed Material membawa kategori, jenis, dan batch bernomor unik", () => {
  const data = buildSeedData();
  assert.equal(data.materialCategories.length, 6);
  assert.equal(data.unitOfMeasures.length, 8);
  assert.equal(data.materials.every((item) => item.categoryId !== "" && item.materialType === "raw"), true);
  assert.equal(data.stockBatches.every((item) => item.batchNo !== "" && item.status === "received"), true);
  assert.equal(data.unitOfMeasures.filter((item) => item.isSystem).length, 4);
});

test("Tanggal batch wajib bila received dan kosong bila requested", () => {
  const data = buildSeedData();
  assert.equal(batchDatesValid(data.stockBatches[0]), true);
  const requested = { ...data.stockBatches[0], id: "bat-r", status: "requested", receivedDate: "" };
  assert.equal(batchDatesValid(requested), true);
  assert.equal(batchDatesValid({ ...requested, receivedDate: "2026-12-01" }), false);
  assert.equal(batchDatesValid({ ...data.stockBatches[0], receivedDate: "" }), false);
});

test("Nomor batch dipakai batch lain ditolak, milik sendiri boleh", () => {
  const data = buildSeedData();
  assert.equal(batchNumberTaken(data, "BAT-0001"), true);
  assert.equal(batchNumberTaken(data, "BAT-9999"), false);
  assert.equal(batchNumberTaken(data, "BAT-0001", "bat-1"), false);
});

test("Hapus batch hanya untuk requested, batch received ditolak", () => {
  const data = buildSeedData();
  data.stockBatches.push({
    id: "bat-req", materialId: "mat-1", batchType: "Purchase", sourcePo: "", receivedDate: "",
    quantity: 10, remainingQty: 0, costPerUnit: 0, status: "requested",
    batchNo: "BAT-REQ", reservedQty: 0, purchaseDate: "2026-12-05"
  });
  data.batchAttachments.push({ id: "att-1", batchId: "bat-req", fileName: "bukti.pdf", storedName: "bukti-x.pdf", sizeBytes: 100, uploadedBy: "Admin Demo", createdAt: "2026-12-05" });
  assert.equal(deleteBatch(data, "bat-req"), true);
  assert.equal(data.stockBatches.some((item) => item.id === "bat-req"), false);
  assert.equal(data.batchAttachments.some((item) => item.batchId === "bat-req"), false);
  assert.equal(deleteBatch(data, "bat-1"), false);
  assert.ok(data.stockBatches.some((item) => item.id === "bat-1"));
  assert.equal(deleteBatch(data, "bat-9"), false);
});

test("Dispose batch received mencatat write_off dan mengurangi stok gudang", () => {
  const data = buildSeedData();
  assert.equal(disposeBatch(data, "bat-1", ""), false);
  assert.equal(disposeBatch(data, "bat-1", "Rusak total"), true);
  assert.equal(data.stockBatches.some((item) => item.id === "bat-1"), false);
  assert.equal(data.materials.find((item) => item.id === "mat-1")?.stockQty, 0);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 0);
  const transaction = data.stockTransactions.find((item) => item.type === "Write Off");
  assert.ok(transaction);
  assert.equal(transaction?.quantity, -500);
  assert.equal(transaction?.batchId, "bat-1");
  assert.equal(transaction?.notes, "Rusak total");
  assert.ok(data.auditEntries?.some((item) => item.entity === "StockBatch" && item.action === "Dispose"));
});

test("Dispose batch requested ditolak", () => {
  const data = buildSeedData();
  data.stockBatches.push({
    id: "bat-req", materialId: "mat-1", batchType: "Purchase", sourcePo: "", receivedDate: "",
    quantity: 10, remainingQty: 0, costPerUnit: 0, status: "requested",
    batchNo: "BAT-REQ", reservedQty: 0, purchaseDate: "2026-12-05"
  });
  assert.equal(disposeBatch(data, "bat-req", "Tidak jadi"), false);
  assert.ok(data.stockBatches.some((item) => item.id === "bat-req"));
});

test("Selisih opname dihitung dari counted dikurangi before", () => {
  assert.equal(opnameVariance(8, 10), -2);
  assert.equal(opnameVariance(10, 10), 0);
  assert.equal(opnameVariance(12, 10), 2);
  assert.equal(opnameResult(8, 10, false), "adjusted");
  assert.equal(opnameResult(10, 10, false), "no_change");
  assert.equal(opnameResult(0, 10, true), "new_batch");
});

test("Batal opname wajib alasan dan tidak bisa diulang", () => {
  const data = buildSeedData();
  data.materialStockOpnames.push({
    id: "so-1", number: "SO-0001", opnameBy: "Admin Demo", totalData: 1,
    status: "review", createdAt: "2026-12-06"
  });
  assert.equal(cancelOpname(data, "so-1", ""), false);
  assert.equal(cancelOpname(data, "so-1", "File salah"), true);
  assert.equal(data.materialStockOpnames[0].status, "cancelled");
  assert.equal(data.materialStockOpnames[0].cancelReason, "File salah");
  assert.equal(cancelOpname(data, "so-1", "Lagi"), false);
  assert.equal(cancelOpname(data, "so-9", "Tidak ada"), false);
});

test("Nonaktifkan master mengubah status, unit sistem terkunci", () => {
  const data = buildSeedData();
  assert.equal(deactivateMaster(data, "materials", "mat-1"), true);
  assert.equal(data.materials.find((item) => item.id === "mat-1")?.status, "Inactive");
  assert.equal(deactivateMaster(data, "materialCategories", "cat-1"), true);
  assert.equal(data.materialCategories.find((item) => item.id === "cat-1")?.status, "Inactive");
  assert.equal(deactivateMaster(data, "unitOfMeasures", "uom-1"), false);
  assert.equal(data.unitOfMeasures.find((item) => item.id === "uom-1")?.status, "Active");
  assert.equal(deactivateMaster(data, "unitOfMeasures", "uom-5"), true);
  assert.equal(data.unitOfMeasures.find((item) => item.id === "uom-5")?.status, "Inactive");
  assert.equal(deactivateMaster(data, "materials", "mat-9"), false);
  assert.equal(deactivateMaster(data, "vendors", "ven-1"), false);
});

test("Jejak aktivitas tercatat untuk dokumen terkait", () => {
  const data = buildSeedData();
  recordActivity(data, "bulk_upload", "up-1", "Admin Demo", "admin@labaku.example", "Upload Created");
  assert.equal(data.activityLogs.length, 1);
  assert.equal(data.activityLogs[0].refType, "bulk_upload");
  assert.equal(data.activityLogs[0].activity, "Upload Created");
});
