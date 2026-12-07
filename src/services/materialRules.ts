// Aturan integritas ERD ruang lingkup Material.
// Semua fungsi di sini murni: menerima StoreData, mengembalikan hasil,
// tanpa bergantung pada state UI atau database secara langsung.
import type { StockBatch, StoreData } from "@/types/models";
import { recordAudit } from "./audit";
import { changeBalance } from "./multiBom";
import { makeId, todayText } from "./store";

// Kosakata status batch dari ERD: requested, delayed, received, partially_received.
export const batchStatuses = ["requested", "delayed", "received", "partially_received"];

// Kosakata status bulk upload dan stock opname dari ERD.
export const documentStatuses = ["mapping", "normalizing_data", "review", "processing", "completed", "cancelled"];

// Kosakata hasil baris stock opname dari ERD.
export const opnameResults = ["adjusted", "new_batch", "no_change", "not_applied"];

// Cek aturan tanggal batch dari ERD: received_date wajib bila status received,
// dan harus kosong bila status requested.
export function batchDatesValid(batch: StockBatch): boolean {
  if (batch.status === "received") return batch.receivedDate.trim() !== "";
  if (batch.status === "requested") return batch.receivedDate.trim() === "";
  return true;
}

// Cek apakah nomor batch sudah dipakai batch lain.
export function batchNumberTaken(data: StoreData, batchNo: string, excludeId = ""): boolean {
  if (batchNo.trim() === "") return false;
  return data.stockBatches.some((item) => item.batchNo === batchNo && item.id !== excludeId);
}

// Hapus batch hanya bila statusnya requested; batch received tidak bisa dihapus.
// Lampiran batch ikut terhapus.
export function deleteBatch(data: StoreData, batchId: string): boolean {
  const batch = data.stockBatches.find((item) => item.id === batchId);
  if (!batch || batch.status !== "requested") return false;
  data.stockBatches = data.stockBatches.filter((item) => item.id !== batchId);
  data.batchAttachments = data.batchAttachments.filter((item) => item.batchId !== batchId);
  return true;
}

// Dispose batch received: alasan wajib, batch dihapus dari inventaris,
// stok material dan saldo Gudang Bahan berkurang, dan tercatat sebagai
// transaksi write_off supaya jejaknya tetap ada.
export function disposeBatch(data: StoreData, batchId: string, reason: string, actor = "Admin Demo"): boolean {
  const batch = data.stockBatches.find((item) => item.id === batchId);
  if (!batch || batch.status !== "received") return false;
  if (reason.trim() === "") return false;
  const material = data.materials.find((item) => item.id === batch.materialId);
  if (!material) return false;
  const removedQty = batch.remainingQty;
  material.stockQty = Math.max(0, material.stockQty - removedQty);
  const rawWarehouse = data.warehouses.find((item) => item.code === "WH-RAW");
  if (rawWarehouse) changeBalance(data, rawWarehouse.id, "Material", material.id, -removedQty);
  data.stockTransactions.push({
    id: makeId("trx"), materialId: material.id, date: todayText(), type: "Write Off",
    quantity: -removedQty, reference: batch.batchNo, balanceAfter: material.stockQty,
    notes: reason, batchId: batch.id, actionBy: actor
  });
  data.stockBatches = data.stockBatches.filter((item) => item.id !== batchId);
  data.batchAttachments = data.batchAttachments.filter((item) => item.batchId !== batchId);
  recordAudit(data, actor, "StockBatch", batch.id, "Dispose", batch.batchNo + " di-dispose: " + reason);
  return true;
}

// Hitung selisih opname: counted dikurangi before, sesuai ERD.
export function opnameVariance(countedQty: number, beforeQty: number): number {
  return countedQty - beforeQty;
}

// Tentukan hasil baris opname dari selisih hitung.
// "not_applied" tidak dihitung di sini; status itu diberikan saat opname
// tidak jadi diterapkan, bukan dari selisih.
export function opnameResult(countedQty: number, beforeQty: number, isNewBatch: boolean): string {
  if (isNewBatch) return "new_batch";
  if (opnameVariance(countedQty, beforeQty) === 0) return "no_change";
  return "adjusted";
}

// Batalkan dokumen stock opname tingkat material; alasan wajib diisi.
export function cancelOpname(data: StoreData, opnameId: string, reason: string): boolean {
  const opname = data.materialStockOpnames.find((item) => item.id === opnameId);
  if (!opname || opname.status === "completed" || opname.status === "cancelled") return false;
  if (reason.trim() === "") return false;
  opname.status = "cancelled";
  opname.cancelReason = reason;
  return true;
}

// Nonaktifkan data induk Material (status inactive), bukan hapus fisik.
// Unit sistem (isSystem) terkunci dari perubahan apa pun.
export function deactivateMaster(data: StoreData, collection: string, entityId: string): boolean {
  if (collection === "materials") {
    const entity = data.materials.find((item) => item.id === entityId);
    if (!entity) return false;
    entity.status = "Inactive";
    return true;
  }
  if (collection === "materialCategories") {
    const entity = data.materialCategories.find((item) => item.id === entityId);
    if (!entity) return false;
    entity.status = "Inactive";
    return true;
  }
  if (collection === "unitOfMeasures") {
    const entity = data.unitOfMeasures.find((item) => item.id === entityId);
    if (!entity || entity.isSystem) return false;
    entity.status = "Inactive";
    return true;
  }
  return false;
}

// Catat jejak aktivitas dokumen bulk upload atau stock opname.
export function recordActivity(data: StoreData, refType: string, refId: string, actorName: string, actorEmail: string, activity: string): void {
  data.activityLogs.push({
    id: makeId("log"), refType, refId, actorName, actorEmail, activity, createdAt: todayText()
  });
}
