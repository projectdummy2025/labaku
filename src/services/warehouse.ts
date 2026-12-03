// WMS: dokumen transfer antar gudang, reservasi stok, dan kartu stok.
import type { StockReservation, StoreData } from "@/types/models";
import { recordAudit } from "./audit";
import { stockBalance } from "./multiBom";
import { makeId, nextNumber, todayText } from "./store";

// Masukan reservasi stok.
export interface ReservationInput {
  warehouseId: string;
  itemType: string;
  itemId: string;
  quantity: number;
  binCode?: string;
  workOrderId?: string;
  materialRequestId?: string;
}

// Jumlah stok yang sedang direservasi untuk satu item di satu gudang.
export function reservedQuantity(data: StoreData, warehouseId: string, itemType: string, itemId: string, binCode = ""): number {
  let total = 0;
  for (const reservation of data.stockReservations ?? []) {
    if (reservation.status !== "Reserved") continue;
    if (reservation.warehouseId === warehouseId && reservation.itemType === itemType && reservation.itemId === itemId && (reservation.binCode ?? "") === binCode) {
      total += reservation.quantity;
    }
  }
  return total;
}

// Stok tersedia: stok fisik dikurangi reservasi aktif.
export function availableStock(data: StoreData, warehouseId: string, itemType: string, itemId: string, binCode = ""): number {
  return stockBalance(data, warehouseId, itemType, itemId, binCode) - reservedQuantity(data, warehouseId, itemType, itemId, binCode);
}

// Reservasi stok untuk kebutuhan work order atau material request.
// Gagal bila stok tersedia tidak mencukupi.
export function reserveStock(data: StoreData, input: ReservationInput, actor: string): StockReservation | undefined {
  if (availableStock(data, input.warehouseId, input.itemType, input.itemId, input.binCode ?? "") < input.quantity) return undefined;
  data.stockReservations = data.stockReservations ?? [];
  const reservation: StockReservation = {
    id: makeId("rsv"), warehouseId: input.warehouseId, itemType: input.itemType, itemId: input.itemId,
    binCode: input.binCode ?? "", quantity: input.quantity,
    workOrderId: input.workOrderId, materialRequestId: input.materialRequestId,
    status: "Reserved", createdAt: todayText()
  };
  data.stockReservations.push(reservation);
  recordAudit(data, actor, "StockReservation", reservation.id, "Reserve", input.itemId + " x" + input.quantity);
  return reservation;
}

// Lepas reservasi stok agar kembali tersedia.
export function releaseReservation(data: StoreData, reservationId: string, actor: string): boolean {
  const reservation = (data.stockReservations ?? []).find((item) => item.id === reservationId);
  if (!reservation || reservation.status !== "Reserved") return false;
  reservation.status = "Released";
  recordAudit(data, actor, "StockReservation", reservation.id, "Release", reservation.itemId);
  return true;
}

// Satu baris kartu stok dengan saldo berjalan.
export interface StockCardRow {
  date: string;
  number: string;
  kind: string;
  notes: string;
  inQuantity: number;
  outQuantity: number;
  balance: number;
}

// Kartu stok satu item di satu gudang: semua mutasi masuk, keluar, dan
// penyesuaian dengan saldo berjalan, plus kiriman yang masih dalam perjalanan.
export function stockCard(data: StoreData, warehouseId: string, itemType: string, itemId: string): StockCardRow[] {
  const rows: StockCardRow[] = [];
  let balance = 0;
  for (const mutation of data.stockMutations) {
    if (mutation.itemType !== itemType || mutation.itemId !== itemId) continue;
    const isIn = mutation.toWarehouseId === warehouseId && mutation.fromWarehouseId !== warehouseId && mutation.kind !== "Transfer Out";
    const isOut = mutation.fromWarehouseId === warehouseId && mutation.toWarehouseId !== warehouseId && mutation.kind !== "Transfer In";
    const isAdjustment = mutation.kind === "Adjustment" && mutation.fromWarehouseId === warehouseId;
    if (!isIn && !isOut && !isAdjustment) continue;
    const inQuantity = isIn ? mutation.quantity : isAdjustment && mutation.quantity > 0 ? mutation.quantity : 0;
    const outQuantity = isOut ? mutation.quantity : isAdjustment && mutation.quantity < 0 ? -mutation.quantity : 0;
    balance += inQuantity - outQuantity;
    rows.push({ date: mutation.date, number: mutation.number, kind: mutation.kind ?? "Transfer", notes: mutation.notes, inQuantity, outQuantity, balance });
  }
  for (const transfer of data.transferOrders ?? []) {
    if (transfer.status !== "In Transit") continue;
    if (transfer.toWarehouseId !== warehouseId || transfer.itemType !== itemType || transfer.itemId !== itemId) continue;
    rows.push({
      date: transfer.createdAt, number: transfer.number, kind: "In Transit",
      notes: "Dalam perjalanan dari " + transfer.fromWarehouseId,
      inQuantity: transfer.shippedQuantity - transfer.receivedQuantity, outQuantity: 0, balance
    });
  }
  return rows;
}
