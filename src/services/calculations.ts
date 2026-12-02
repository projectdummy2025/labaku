// Perhitungan bisnis murni: total penjualan, kebutuhan BOM, stok, dan COGS.
import type { BillOfMaterials, Material, Routing, SalesLine } from "@/types/models";

// Subtotal satu baris sesudah diskon.
export function lineSubtotal(line: SalesLine): number {
  const gross = line.quantity * line.unitPrice;
  const discount = (gross * line.discountPercent) / 100;
  return Math.round(gross - discount);
}

// Ringkasan subtotal, pajak, dan total dari daftar baris.
export function salesSummary(lines: SalesLine[], taxRatePercent: number): { subtotal: number; tax: number; total: number } {
  const subtotal = lines.reduce((sum, line) => sum + lineSubtotal(line), 0);
  const tax = Math.round((subtotal * taxRatePercent) / 100);
  return { subtotal, tax, total: subtotal + tax };
}

// Kebutuhan satu material untuk sejumlah produk, termasuk waste.
// Hasil dipertahankan sebagai pecahan agar perhitungan biaya tidak membengkak;
// pembulatan ke atas hanya dilakukan saat menulis kuantitas dokumen.
export function materialNeed(quantityPerUnit: number, wastePercent: number, productQty: number): number {
  const withWaste = quantityPerUnit * (1 + wastePercent / 100);
  return Math.round(withWaste * productQty * 1000) / 1000;
}

// Status ketersediaan satu baris permintaan material.
export function availabilityStatus(requestedQty: number, stockQty: number): string {
  if (stockQty >= requestedQty) return "Available";
  if (stockQty > 0) return "Partially Available";
  return "Not Available";
}

// Hitung fulfillable dan shortage terhadap stok saat ini.
export function fulfillableSplit(requestedQty: number, stockQty: number): { fulfillableQty: number; shortageQty: number } {
  const fulfillableQty = Math.min(requestedQty, Math.max(stockQty, 0));
  return { fulfillableQty, shortageQty: requestedQty - fulfillableQty };
}

// Status header material request dari status baris-barisnya.
export function requestHeaderStatus(lineStatuses: string[]): string {
  if (lineStatuses.length === 0) return "Pending";
  if (lineStatuses.every((status) => status === "Available")) return "Fulfilled";
  if (lineStatuses.some((status) => status !== "Not Available")) return "Partially Fulfilled";
  return "Pending";
}

// Perkiraan COGS satu unit produk dari BOM dan harga material.
export function forecastedCogs(bom: BillOfMaterials, materials: Material[]): number {
  let total = 0;
  for (const line of bom.lines) {
    const material = materials.find((item) => item.id === line.materialId);
    if (material) total += line.quantity * (1 + line.wastePercent / 100) * material.price;
  }
  return Math.round(total);
}

// Estimasi durasi produksi menit dari routing dan jumlah produk.
export function estimatedDuration(routing: Routing, productQty: number): number {
  let total = 0;
  for (const operation of routing.operations) {
    total += operation.setupMinutes + operation.runMinutes * productQty;
  }
  return total;
}

// Format angka rupiah sederhana.
export function formatRupiah(value: number): string {
  return "Rp " + Math.round(value).toLocaleString("id-ID");
}
