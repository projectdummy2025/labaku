// Alur status Material Request sesuai temuan: New Request, Preparing,
// Transferring, Completed, atau Cancelled. Request lahir dari Work Order,
// tidak dibuat manual dari menu Material Requests.
import type { MaterialRequest, StoreData } from "@/types/models";
import { fulfillableSplit } from "./calculations";
import { todayText } from "./store";
import { availableStock } from "./warehouse";

// Semua status header yang dikenal, urut alur.
export const requestStatuses = ["New Request", "Preparing", "Transferring", "Completed", "Cancelled"];

// Catat perubahan status ke linimasa Logs berstempel tanggal.
function recordLog(request: MaterialRequest, message: string): void {
  request.logs.push(todayText() + " " + message);
}

// Hitung ulang fulfillable dan shortage terhadap stok tersedia Gudang Bahan.
// Definisi sama dengan MRP: sesudah reservasi, bukan saldo fisik.
function refreshLines(data: StoreData, request: MaterialRequest): void {
  const rawWarehouse = data.warehouses.find((item) => item.code === "WH-RAW");
  for (const line of request.lines) {
    const material = data.materials.find((item) => item.id === line.materialId);
    const stock = rawWarehouse ? availableStock(data, rawWarehouse.id, "Material", line.materialId) : (material?.stockQty ?? 0);
    const split = fulfillableSplit(line.requestedQty, stock);
    line.fulfillableQty = split.fulfillableQty;
    line.shortageQty = split.shortageQty;
  }
}

// Mulai persiapan: hanya dari New Request, angka ketersediaan dihitung ulang.
export function startPreparation(data: StoreData, requestId: string): boolean {
  const request = data.materialRequests.find((item) => item.id === requestId);
  if (!request || request.status !== "New Request") return false;
  refreshLines(data, request);
  request.status = "Preparing";
  recordLog(request, "Status changed to Preparing");
  return true;
}

// Batalkan request: hanya dari New Request, baris tetap Not Started.
export function cancelRequest(data: StoreData, requestId: string): boolean {
  const request = data.materialRequests.find((item) => item.id === requestId);
  if (!request || request.status !== "New Request") return false;
  request.status = "Cancelled";
  recordLog(request, "Status changed to Cancelled");
  return true;
}

// Majukan tahap sesudah persiapan: Preparing ke Transferring, lalu Completed.
// Di aplikasi asal tahap ini hanya baca; tombolnya tambahan labaku supaya
// alur bisa selesai, dan penyelesaian mengisi Fulfillable serta Shortage.
export function advanceRequest(data: StoreData, requestId: string): boolean {
  const request = data.materialRequests.find((item) => item.id === requestId);
  if (!request) return false;
  if (request.status === "Preparing") {
    request.status = "Transferring";
    recordLog(request, "Status changed to Transferring");
    return true;
  }
  if (request.status !== "Transferring") return false;
  refreshLines(data, request);
  // Baris selesai hanya bila kebutuhan terpenuhi penuh dari stok tersedia.
  for (const line of request.lines) {
    if (line.shortageQty === 0) line.status = "Completed";
  }
  request.status = "Completed";
  recordLog(request, "Status changed to Completed");
  return true;
}
