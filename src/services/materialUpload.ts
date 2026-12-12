// Alur Mapping dan Review Bulk Upload serta Stock Opname tingkat material.
// Terverifikasi di aplikasi asal pada 2026-12-12 dengan izin input/upload:
// Map Columns memakai auto-match dan kolom AI Recommendation, Review Data
// berupa grid yang bisa diedit, dan Apply opname menghasilkan empat hasil
// Adjusted, New Batch, No Change, dan Not Applied.
import type {
  BulkUploadRow, MaterialStockOpnameItem, StoreData, UploadMapping
} from "@/types/models";
import { changeBalance } from "./multiBom";
import { recordActivity } from "./materialRules";
import { makeId, nextNumber, todayText } from "./store";

// Satu field sistem tujuan pemetaan kolom file.
export interface SystemField {
  fieldName: string;
  fieldLabel: string;
  required: boolean;
  aliases: string[];
}

// Field sistem Bulk Upload persis seperti langkah Map Columns aplikasi asal.
export const bulkFields: SystemField[] = [
  { fieldName: "sku", fieldLabel: "SKU", required: false, aliases: ["sku", "material code", "code"] },
  { fieldName: "materialName", fieldLabel: "Material Name", required: true, aliases: ["material name", "name"] },
  { fieldName: "categoryName", fieldLabel: "Category", required: true, aliases: ["category", "material category"] },
  { fieldName: "abcClass", fieldLabel: "ABC Classification", required: true, aliases: ["abc classification", "abc class", "abc"] },
  { fieldName: "materialType", fieldLabel: "Material Type", required: true, aliases: ["material type", "type"] },
  { fieldName: "unitName", fieldLabel: "Unit of Measurement", required: true, aliases: ["unit of measurement", "unit of measure", "unit", "uom"] },
  { fieldName: "status", fieldLabel: "Status", required: false, aliases: ["status"] },
  { fieldName: "description", fieldLabel: "Description", required: false, aliases: ["description", "desc"] },
  { fieldName: "stockRisk", fieldLabel: "Stock Risk", required: false, aliases: ["stock risk", "low stock threshold"] }
];

// Field sistem Stock Opname persis seperti langkah Mapping aplikasi asal.
export const opnameFields: SystemField[] = [
  { fieldName: "materialSku", fieldLabel: "Material SKU", required: true, aliases: ["material sku", "sku", "material code"] },
  { fieldName: "batchNumber", fieldLabel: "Batch Number", required: true, aliases: ["batch number", "batch no", "batch"] },
  { fieldName: "countedQty", fieldLabel: "Counted Quantity", required: true, aliases: ["counted quantity", "counted qty", "counted"] },
  { fieldName: "reason", fieldLabel: "Reason", required: false, aliases: ["reason", "notes"] }
];

// Hasil parse satu file CSV: judul kolom dan baris nilai mentah.
export interface ParsedFile {
  headers: string[];
  rows: Record<string, string>[];
}

// Pisahkan satu baris CSV dengan dukungan tanda kutip sederhana.
function splitLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (const letter of line) {
    if (letter === '"') quoted = !quoted;
    else if (letter === "," && !quoted) { cells.push(current.trim()); current = ""; }
    else current += letter;
  }
  cells.push(current.trim());
  return cells;
}

// Parse teks CSV menjadi judul kolom dan baris nilai.
export function parseCsv(csvText: string): ParsedFile {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = splitLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cells = splitLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => { row[header] = cells[index] ?? ""; });
    return row;
  });
  return { headers, rows };
}

// Samakan teks judul kolom untuk pencocokan: huruf kecil, spasi tunggal.
function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

// Sarankan field sistem untuk satu kolom file.
// Cocok persis berarti auto-match; mirip sebagian menjadi AI Recommendation.
export function suggestField(sourceColumn: string, fields: SystemField[]): { systemField: string; matchStatus: string } {
  const source = normalizeText(sourceColumn);
  const exact = fields.find((field) => field.aliases.includes(source));
  if (exact) return { systemField: exact.fieldName, matchStatus: "auto_matched" };
  const similar = fields.find((field) => field.aliases.some((alias) => source.includes(alias) || alias.includes(source)));
  if (similar) return { systemField: similar.fieldName, matchStatus: "ai_recommendation" };
  return { systemField: "", matchStatus: "unmatched" };
}

// Buat baris pemetaan awal untuk semua kolom file yang diunggah.
function buildMappings(refType: string, refId: string, headers: string[], fields: SystemField[]): UploadMapping[] {
  return headers.map((header) => {
    const suggestion = suggestField(header, fields);
    const field = fields.find((item) => item.fieldName === suggestion.systemField);
    return {
      id: makeId("map"), refType, refId, sourceColumn: header,
      systemField: suggestion.systemField, matchStatus: suggestion.matchStatus,
      recommendation: suggestion.matchStatus === "ai_recommendation" ? (field?.fieldLabel ?? "") : "",
      required: field?.required ?? false
    };
  });
}

// Periksa semua field wajib sudah terpetakan ke satu kolom file.
export function mappingComplete(mappings: UploadMapping[], fields: SystemField[]): boolean {
  return fields.filter((field) => field.required)
    .every((field) => mappings.some((item) => item.systemField === field.fieldName));
}

// Terapkan pilihan pemetaan pengguna: kolom yang berubah menjadi manual.
function applyMappingChoice(data: StoreData, refType: string, refId: string, choices: Record<string, string>, fields: SystemField[]): UploadMapping[] {
  const mappings = data.uploadMappings.filter((item) => item.refType === refType && item.refId === refId);
  for (const mapping of mappings) {
    const chosen = choices[mapping.sourceColumn];
    if (chosen === undefined || chosen === mapping.systemField) continue;
    mapping.systemField = chosen;
    mapping.matchStatus = "manual";
    mapping.required = fields.find((field) => field.fieldName === chosen)?.required ?? false;
  }
  return mappings;
}

// Ambil nilai satu field sistem dari baris mentah lewat pemetaan aktif.
function mappedValue(sourceData: string, mappings: UploadMapping[], fieldName: string): string {
  const mapping = mappings.find((item) => item.systemField === fieldName);
  if (!mapping) return "";
  const source = JSON.parse(sourceData) as Record<string, string>;
  return (source[mapping.sourceColumn] ?? "").trim();
}

// Samakan nilai jenis material dari file ke kosakata internal.
function normalizeType(value: string): string {
  const text = normalizeText(value);
  if (text.includes("semi")) return "semi_finished";
  if (text.includes("finished")) return "finished";
  if (text.includes("raw")) return "raw";
  return text.replace(/ /g, "_");
}

// Periksa satu baris review bulk upload dan tandai yang perlu perhatian.
export function checkBulkRow(data: StoreData, row: BulkUploadRow): void {
  const problems: string[] = [];
  if (row.materialName.trim() === "") problems.push("Material Name wajib diisi");
  const category = data.materialCategories.find((item) => normalizeText(item.name) === normalizeText(row.categoryName));
  if (!category) problems.push("Category tidak dikenal");
  const unit = data.unitOfMeasures.find((item) =>
    normalizeText(item.name) === normalizeText(row.unitName) || normalizeText(item.alias ?? "") === normalizeText(row.unitName));
  if (!unit) problems.push("Unit of Measurement tidak dikenal");
  if (!["A", "B", "C"].includes(row.abcClass.trim().toUpperCase().slice(0, 1))) problems.push("ABC Classification harus A, B, atau C");
  if (!["raw", "semi_finished", "finished"].includes(normalizeType(row.materialType))) problems.push("Material Type tidak dikenal");
  row.rowStatus = problems.length > 0 ? "need_attention" : "valid";
  row.errorMessage = problems.length > 0 ? problems.join("; ") : undefined;
}

// Isi field baris review dari data mentah sesuai pemetaan aktif.
function fillBulkRow(data: StoreData, row: BulkUploadRow, mappings: UploadMapping[]): void {
  row.sku = mappedValue(row.sourceData, mappings, "sku");
  row.materialName = mappedValue(row.sourceData, mappings, "materialName");
  row.categoryName = mappedValue(row.sourceData, mappings, "categoryName");
  row.abcClass = mappedValue(row.sourceData, mappings, "abcClass");
  row.materialType = mappedValue(row.sourceData, mappings, "materialType");
  row.unitName = mappedValue(row.sourceData, mappings, "unitName");
  row.status = mappedValue(row.sourceData, mappings, "status");
  row.description = mappedValue(row.sourceData, mappings, "description");
  row.stockRisk = Number(mappedValue(row.sourceData, mappings, "stockRisk")) || 0;
  checkBulkRow(data, row);
}

// Buat dokumen bulk upload dari file CSV: status mapping, baris review siap.
export function createBulkUpload(data: StoreData, fileName: string, csvText: string, actor: string): string {
  const parsed = parseCsv(csvText);
  const uploadId = makeId("bum");
  data.bulkUploads.push({
    id: uploadId, uploadId: nextNumber(data, "bulkUpload", "BUM"), fileName,
    createdBy: actor, totalData: parsed.rows.length, dataInFile: parsed.rows.length,
    dataAfterReview: 0, importedData: 0, invalidData: 0, status: "mapping", createdAt: todayText()
  });
  data.uploadMappings.push(...buildMappings("bulk_upload", uploadId, parsed.headers, bulkFields));
  parsed.rows.forEach((source, index) => {
    data.bulkUploadRows.push({
      id: makeId("row"), uploadId, rowNumber: index + 1, sku: "", materialName: "",
      categoryName: "", abcClass: "", materialType: "", unitName: "", status: "",
      stockRisk: 0, description: "", rowStatus: "need_attention",
      sourceData: JSON.stringify(source)
    });
  });
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Upload Created");
  return uploadId;
}

// Normalize and Review: kunci pemetaan, isi baris review, status review.
export function normalizeBulk(data: StoreData, uploadId: string, choices: Record<string, string>, actor: string): boolean {
  const upload = data.bulkUploads.find((item) => item.id === uploadId);
  if (!upload || upload.status === "completed" || upload.status === "cancelled") return false;
  const mappings = applyMappingChoice(data, "bulk_upload", uploadId, choices, bulkFields);
  if (!mappingComplete(mappings, bulkFields)) return false;
  upload.status = "normalizing_data";
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Normalization Started");
  for (const row of data.bulkUploadRows.filter((item) => item.uploadId === uploadId)) {
    fillBulkRow(data, row, mappings);
  }
  upload.status = "review";
  upload.dataAfterReview = data.bulkUploadRows.filter((item) => item.uploadId === uploadId).length;
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Normalization Finished");
  return true;
}

// Simpan grid Review Data sebagai draft: baris diganti, status tetap review.
export function saveBulkDraft(data: StoreData, uploadId: string, editedRows: BulkUploadRow[], actor: string): boolean {
  const upload = data.bulkUploads.find((item) => item.id === uploadId);
  if (!upload || upload.status !== "review") return false;
  data.bulkUploadRows = data.bulkUploadRows.filter((item) => item.uploadId !== uploadId);
  for (const row of editedRows) {
    const saved: BulkUploadRow = { ...row, id: row.id || makeId("row"), uploadId, sourceData: row.sourceData || "{}" };
    checkBulkRow(data, saved);
    data.bulkUploadRows.push(saved);
  }
  upload.totalData = editedRows.length;
  upload.dataAfterReview = editedRows.length;
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Draft Saved");
  return true;
}

// Import Data: baris valid menjadi material, SKU kosong dibuat otomatis.
export function importBulk(data: StoreData, uploadId: string, actor: string): boolean {
  const upload = data.bulkUploads.find((item) => item.id === uploadId);
  if (!upload || upload.status !== "review") return false;
  upload.status = "processing";
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Import Started");
  let imported = 0;
  for (const row of data.bulkUploadRows.filter((item) => item.uploadId === uploadId)) {
    checkBulkRow(data, row);
    if (row.rowStatus !== "valid") continue;
    const category = data.materialCategories.find((item) => normalizeText(item.name) === normalizeText(row.categoryName));
    const unit = data.unitOfMeasures.find((item) =>
      normalizeText(item.name) === normalizeText(row.unitName) || normalizeText(item.alias ?? "") === normalizeText(row.unitName));
    const materialId = makeId("mat");
    data.materials.push({
      id: materialId, name: row.materialName.trim(),
      code: row.sku.trim() || nextNumber(data, "materialCode", "MAT"),
      unit: unit?.alias || row.unitName, vendorId: "", price: 0, stockQty: 0,
      lowStockThreshold: row.stockRisk, abcClass: row.abcClass.trim().toUpperCase().slice(0, 1),
      description: row.description, status: normalizeText(row.status) === "inactive" ? "Inactive" : "Active",
      categoryId: category?.id ?? "", materialType: normalizeType(row.materialType)
    });
    row.rowStatus = "imported";
    row.importedMaterialId = materialId;
    imported += 1;
  }
  upload.importedData = imported;
  upload.invalidData = data.bulkUploadRows.filter((item) => item.uploadId === uploadId && item.rowStatus === "need_attention").length;
  upload.status = "completed";
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Import Completed");
  return true;
}

// Batalkan bulk upload dari langkah Mapping atau Review (Cancel Upload).
export function cancelBulk(data: StoreData, uploadId: string, actor: string): boolean {
  const upload = data.bulkUploads.find((item) => item.id === uploadId);
  if (!upload || upload.status === "completed" || upload.status === "cancelled") return false;
  upload.status = "cancelled";
  recordActivity(data, "bulk_upload", uploadId, actor, "", "Upload Cancelled");
  return true;
}

// Isi satu baris opname dari data mentah sesuai pemetaan aktif.
// Baris hasil upload boleh tiba dengan SKU atau nomor batch kosong.
function fillOpnameItem(data: StoreData, item: MaterialStockOpnameItem, mappings: UploadMapping[]): void {
  item.materialSku = mappedValue(item.sourceData, mappings, "materialSku");
  item.batchNumber = mappedValue(item.sourceData, mappings, "batchNumber");
  item.countedQty = Number(mappedValue(item.sourceData, mappings, "countedQty")) || 0;
  item.reason = mappedValue(item.sourceData, mappings, "reason") || undefined;
  const material = data.materials.find((entry) => entry.code === item.materialSku);
  item.materialId = material?.id ?? "";
  const batch = data.stockBatches.find((entry) => entry.batchNo === item.batchNumber && entry.materialId === item.materialId);
  item.batchId = batch?.id;
  item.initialQty = batch?.quantity ?? 0;
  item.beforeQty = batch?.remainingQty ?? 0;
  item.variance = item.countedQty - item.beforeQty;
  item.result = "not_applied";
}

// Buat dokumen stock opname dari file CSV: status mapping, baris siap review.
export function createOpnameUpload(data: StoreData, fileName: string, csvText: string, actor: string): string {
  const parsed = parseCsv(csvText);
  const opnameId = makeId("so");
  data.materialStockOpnames.push({
    id: opnameId, number: nextNumber(data, "materialOpname", "SO"), sourceFile: fileName,
    opnameBy: actor, totalData: parsed.rows.length, status: "mapping", createdAt: todayText()
  });
  data.uploadMappings.push(...buildMappings("material_stock_opname", opnameId, parsed.headers, opnameFields));
  for (const source of parsed.rows) {
    data.materialStockOpnameItems.push({
      id: makeId("soi"), opnameId, materialId: "", initialQty: 0, beforeQty: 0,
      countedQty: 0, variance: 0, result: "not_applied", materialSku: "", batchNumber: "",
      createNewBatch: false, costPerUnit: 0, sourceData: JSON.stringify(source)
    });
  }
  recordActivity(data, "material_stock_opname", opnameId, actor, "", "Upload Created");
  return opnameId;
}

// Confirm Mapping: kunci pemetaan opname, isi baris, status review.
export function confirmOpnameMapping(data: StoreData, opnameId: string, choices: Record<string, string>, actor: string): boolean {
  const opname = data.materialStockOpnames.find((item) => item.id === opnameId);
  if (!opname || opname.status === "completed" || opname.status === "cancelled") return false;
  const mappings = applyMappingChoice(data, "material_stock_opname", opnameId, choices, opnameFields);
  if (!mappingComplete(mappings, opnameFields)) return false;
  for (const item of data.materialStockOpnameItems.filter((entry) => entry.opnameId === opnameId)) {
    fillOpnameItem(data, item, mappings);
  }
  opname.status = "review";
  recordActivity(data, "material_stock_opname", opnameId, actor, "", "Mapping Confirmed");
  return true;
}

// Simpan grid review opname sebagai draft, termasuk panel Create New Batch.
export function saveOpnameDraft(data: StoreData, opnameId: string, editedItems: MaterialStockOpnameItem[], actor: string): boolean {
  const opname = data.materialStockOpnames.find((item) => item.id === opnameId);
  if (!opname || opname.status !== "review") return false;
  data.materialStockOpnameItems = data.materialStockOpnameItems.filter((item) => item.opnameId !== opnameId);
  for (const item of editedItems) {
    const material = data.materials.find((entry) => entry.code === item.materialSku);
    const batch = data.stockBatches.find((entry) => entry.batchNo === item.batchNumber && entry.materialId === (material?.id ?? ""));
    data.materialStockOpnameItems.push({
      ...item, id: item.id || makeId("soi"), opnameId,
      materialId: material?.id ?? "", batchId: item.createNewBatch ? undefined : batch?.id,
      initialQty: item.createNewBatch ? item.countedQty : (batch?.quantity ?? item.initialQty),
      beforeQty: item.createNewBatch ? 0 : (batch?.remainingQty ?? item.beforeQty),
      variance: item.countedQty - (item.createNewBatch ? 0 : (batch?.remainingQty ?? item.beforeQty)),
      result: "not_applied", sourceData: item.sourceData || "{}"
    });
  }
  opname.totalData = editedItems.length;
  recordActivity(data, "material_stock_opname", opnameId, actor, "", "Draft Saved");
  return true;
}

// Catat transaksi adjustment dan gerakkan saldo Gudang Bahan.
function recordAdjustment(data: StoreData, item: MaterialStockOpnameItem, batchId: string, quantity: number, actor: string): void {
  const material = data.materials.find((entry) => entry.id === item.materialId);
  if (!material) return;
  material.stockQty = Math.max(0, material.stockQty + quantity);
  const rawWarehouse = data.warehouses.find((entry) => entry.code === "WH-RAW");
  if (rawWarehouse) changeBalance(data, rawWarehouse.id, "Material", material.id, quantity);
  data.stockTransactions.push({
    id: makeId("trx"), materialId: material.id, date: todayText(), type: "Adjustment",
    quantity, reference: item.batchNumber || batchId, balanceAfter: material.stockQty,
    notes: item.reason ?? "Stock opname", batchId, actionBy: actor
  });
}

// Terapkan satu baris opname; hasil akhir ditulis ke baris itu sendiri.
function applyOpnameItem(data: StoreData, item: MaterialStockOpnameItem, actor: string): void {
  const material = data.materials.find((entry) => entry.id === item.materialId);
  if (!material || item.countedQty < 0) { item.result = "not_applied"; return; }
  if (item.createNewBatch) {
    if (!item.purchaseDate || !item.receivedDate) { item.result = "not_applied"; return; }
    const batchId = makeId("bat");
    const batchNo = nextNumber(data, "batchNumber", "BAT");
    data.stockBatches.push({
      id: batchId, materialId: material.id, batchType: "Opname", sourcePo: "",
      receivedDate: item.receivedDate, quantity: item.countedQty, remainingQty: item.countedQty,
      costPerUnit: item.costPerUnit, status: "received", batchNo, reservedQty: 0,
      purchaseDate: item.purchaseDate, expiryDate: item.expiryDate,
      storageLocation: item.storageLocation, vendorId: item.vendorId
    });
    item.batchId = batchId;
    item.batchNumber = batchNo;
    item.initialQty = item.countedQty;
    item.beforeQty = 0;
    item.variance = item.countedQty;
    recordAdjustment(data, item, batchId, item.countedQty, actor);
    item.result = "new_batch";
    return;
  }
  const batch = data.stockBatches.find((entry) => entry.id === item.batchId);
  if (!batch) { item.result = "not_applied"; return; }
  item.initialQty = batch.quantity;
  item.beforeQty = batch.remainingQty;
  item.variance = item.countedQty - item.beforeQty;
  batch.remainingQty = item.countedQty;
  if (item.variance !== 0) recordAdjustment(data, item, batch.id, item.variance, actor);
  item.result = item.variance === 0 ? "no_change" : "adjusted";
}

// Apply Stock Opname sesudah dialog konfirmasi Yes, Apply di UI.
export function applyOpname(data: StoreData, opnameId: string, actor: string): boolean {
  const opname = data.materialStockOpnames.find((item) => item.id === opnameId);
  if (!opname || opname.status !== "review") return false;
  for (const item of data.materialStockOpnameItems.filter((entry) => entry.opnameId === opnameId)) {
    applyOpnameItem(data, item, actor);
  }
  opname.status = "completed";
  opname.appliedAt = todayText();
  recordActivity(data, "material_stock_opname", opnameId, actor, "", "Stock Opname Applied");
  return true;
}

// Hitung empat kartu hasil opname: Adjusted, New Batch, No Change, Not Applied.
export function opnameCounts(items: MaterialStockOpnameItem[]): Record<string, number> {
  const counts: Record<string, number> = { adjusted: 0, new_batch: 0, no_change: 0, not_applied: 0 };
  for (const item of items) {
    if (counts[item.result] !== undefined) counts[item.result] += 1;
  }
  return counts;
}

// Ringkasan stok detail material: On-Hand, Average Cost, Current Stock
// Value, dan Total Batches, dihitung dari batch yang tersisa.
export function materialSummary(data: StoreData, materialId: string): Record<string, number> {
  const batches = data.stockBatches.filter((item) => item.materialId === materialId);
  const onHand = batches.reduce((total, batch) => total + batch.remainingQty, 0);
  const stockValue = batches.reduce((total, batch) => total + batch.remainingQty * batch.costPerUnit, 0);
  const material = data.materials.find((item) => item.id === materialId);
  const averageCost = onHand > 0 ? Math.round(stockValue / onHand) : (material?.price ?? 0);
  return { onHand, averageCost, stockValue, totalBatches: batches.length };
}
