// Test alur Mapping/Review Bulk Upload dan Stock Opname (temuan 2026-12-12).
import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData } from "./seedData";
import {
  applyOpname, bulkFields, cancelBulk, confirmOpnameMapping, createBulkUpload,
  createOpnameUpload, importBulk, mappingComplete, materialSummary,
  normalizeBulk, opnameCounts, opnameFields, parseCsv, saveBulkDraft,
  saveOpnameDraft, suggestField
} from "./materialUpload";

// File bulk upload contoh dengan judul kolom persis template aplikasi asal.
const bulkCsv = [
  "Material Name,SKU,Category,ABC Classification,Material Type,Unit of Measurement,Stock Risk,Description",
  "Kayu Uji,,Kayu,A - High Value,Raw Material,Pcs,5,Data uji",
  "Baris Rusak,,Kategori Gaib,Z,Raw Material,Pcs,5,Perlu perhatian"
].join("\n");

test("Parse CSV membaca judul kolom dan baris nilai", () => {
  const parsed = parseCsv(bulkCsv);
  assert.equal(parsed.headers.length, 8);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0]["Material Name"], "Kayu Uji");
});

test("Auto-match untuk kolom persis, AI Recommendation untuk kolom mirip", () => {
  assert.deepEqual(suggestField("Material Name", bulkFields), { systemField: "materialName", matchStatus: "auto_matched" });
  assert.deepEqual(suggestField("Unit of Measure", bulkFields), { systemField: "unitName", matchStatus: "auto_matched" });
  assert.equal(suggestField("Nama Material", bulkFields).matchStatus, "unmatched");
  assert.equal(suggestField("Counted", opnameFields).matchStatus, "auto_matched");
  assert.equal(suggestField("Batch", opnameFields).systemField, "batchNumber");
});

test("Bulk upload: mapping, normalize, draft, lalu import membuat material", () => {
  const data = buildSeedData();
  const uploadId = createBulkUpload(data, "uji.csv", bulkCsv, "Admin Demo");
  const upload = data.bulkUploads.find((item) => item.id === uploadId);
  assert.equal(upload?.status, "mapping");
  assert.equal(upload?.totalData, 2);
  const mappings = data.uploadMappings.filter((item) => item.refId === uploadId);
  assert.equal(mappings.every((item) => item.matchStatus === "auto_matched"), true);
  assert.equal(mappingComplete(mappings, bulkFields), true);

  assert.equal(normalizeBulk(data, uploadId, {}, "Admin Demo"), true);
  assert.equal(upload?.status, "review");
  const rows = data.bulkUploadRows.filter((item) => item.uploadId === uploadId);
  assert.equal(rows[0].rowStatus, "valid");
  assert.equal(rows[1].rowStatus, "need_attention");

  // Draft: baris rusak diperbaiki lewat grid, lalu disimpan.
  const edited = rows.map((row) => ({ ...row }));
  edited[1].categoryName = "Kayu";
  edited[1].abcClass = "B";
  assert.equal(saveBulkDraft(data, uploadId, edited, "Admin Demo"), true);
  assert.equal(data.bulkUploadRows.every((row) => row.rowStatus === "valid"), true);

  const before = data.materials.length;
  assert.equal(importBulk(data, uploadId, "Admin Demo"), true);
  assert.equal(upload?.status, "completed");
  assert.equal(upload?.importedData, 2);
  assert.equal(upload?.invalidData, 0);
  assert.equal(data.materials.length, before + 2);
  const created = data.materials.find((item) => item.name === "Kayu Uji");
  assert.ok(created);
  assert.match(created?.code ?? "", /^MAT-\d{4}$/);
  assert.equal(created?.categoryId, "cat-1");
  assert.equal(created?.materialType, "raw");
  assert.equal(data.activityLogs.some((log) => log.activity === "Import Completed"), true);
});

test("Bulk upload: field wajib belum terpetakan ditolak, cancel bekerja", () => {
  const data = buildSeedData();
  const uploadId = createBulkUpload(data, "uji.csv", "Nama,SKU\nKayu Uji,", "Admin Demo");
  assert.equal(normalizeBulk(data, uploadId, {}, "Admin Demo"), false);
  assert.equal(cancelBulk(data, uploadId, "Admin Demo"), true);
  assert.equal(data.bulkUploads[0].status, "cancelled");
  assert.equal(cancelBulk(data, uploadId, "Admin Demo"), false);
});

test("Stock opname upload: mapping, review, apply empat hasil", () => {
  const data = buildSeedData();
  const csv = [
    "Material SKU,Batch Number,Counted Quantity,Reason",
    "MAT-001,BAT-0001,480,Hitung ulang",
    "MAT-003,BAT-0002,2000,Sama",
    ",,1,Baris kosong dari upload",
    "MAT-002,,10,Batch baru"
  ].join("\n");
  const opnameId = createOpnameUpload(data, "opname.csv", csv, "Admin Demo");
  assert.equal(data.materialStockOpnames[0].status, "mapping");
  assert.equal(confirmOpnameMapping(data, opnameId, {}, "Admin Demo"), true);
  assert.equal(data.materialStockOpnames[0].status, "review");
  const items = data.materialStockOpnameItems.filter((item) => item.opnameId === opnameId);
  assert.equal(items[0].beforeQty, 500);
  assert.equal(items[2].materialSku, "");

  // Baris terakhir memakai panel Create New Batch sebelum Apply.
  const edited = items.map((item) => ({ ...item }));
  edited[3].createNewBatch = true;
  edited[3].purchaseDate = "2026-12-12";
  edited[3].receivedDate = "2026-12-12";
  edited[3].costPerUnit = 1000;
  edited[3].storageLocation = "A1";
  assert.equal(saveOpnameDraft(data, opnameId, edited, "Admin Demo"), true);

  assert.equal(applyOpname(data, opnameId, "Admin Demo"), true);
  assert.equal(data.materialStockOpnames[0].status, "completed");
  const applied = data.materialStockOpnameItems.filter((item) => item.opnameId === opnameId);
  assert.deepEqual(opnameCounts(applied), { adjusted: 1, new_batch: 1, no_change: 1, not_applied: 1 });
  assert.equal(data.stockBatches.find((batch) => batch.id === "bat-1")?.remainingQty, 480);
  assert.equal(data.materials.find((item) => item.id === "mat-1")?.stockQty, 480);
  const newBatch = data.stockBatches.find((batch) => batch.materialId === "mat-2");
  assert.ok(newBatch);
  assert.equal(newBatch?.remainingQty, 10);
  assert.equal(newBatch?.costPerUnit, 1000);
  assert.equal(data.materials.find((item) => item.id === "mat-2")?.stockQty, 50);
  assert.equal(applyOpname(data, opnameId, "Admin Demo"), false);
});

test("Create New Batch tanpa tanggal wajib menjadi Not Applied", () => {
  const data = buildSeedData();
  const opnameId = createOpnameUpload(data, "opname.csv", "Material SKU,Batch Number,Counted Quantity,Reason\nMAT-002,,5,Uji", "Admin Demo");
  assert.equal(confirmOpnameMapping(data, opnameId, {}, "Admin Demo"), true);
  const edited = data.materialStockOpnameItems.map((item) => ({ ...item, createNewBatch: true }));
  assert.equal(saveOpnameDraft(data, opnameId, edited, "Admin Demo"), true);
  assert.equal(applyOpname(data, opnameId, "Admin Demo"), true);
  assert.equal(data.materialStockOpnameItems[0].result, "not_applied");
});

test("Ringkasan detail material dari batch: on-hand, rata-rata, nilai, jumlah batch", () => {
  const data = buildSeedData();
  const summary = materialSummary(data, "mat-1");
  assert.equal(summary.onHand, 500);
  assert.equal(summary.averageCost, 14500);
  assert.equal(summary.stockValue, 500 * 14500);
  assert.equal(summary.totalBatches, 1);
  assert.equal(materialSummary(data, "mat-2").totalBatches, 0);
});
