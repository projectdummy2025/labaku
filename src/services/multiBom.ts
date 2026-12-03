// Multi-level BOM, HPP per level, gudang, subkon, dan reject.
import type { BillOfMaterials, RejectRecord, StoreData, TransferOrder, WorkCosting, WorkOrder } from "@/types/models";
import { recordAudit } from "./audit";
import { materialNeed } from "./calculations";
import { makeId, nextNumber, todayText } from "./store";

// Tarif tenaga kerja per menit sebagai cadangan bila work center belum punya tarif per jam.
export const laborRatePerMinute = 1000;

// Persentase overhead dari biaya material dan proses.
export const overheadPercent = 10;

// Satu baris kebutuhan bahan mentah hasil ledakan BOM.
export interface RawNeed {
  materialId: string;
  quantity: number;
}

// Cari BOM aktif untuk satu produk: BOM default aktif dipilih lebih dulu,
// bila tidak ada, BOM aktif pertama yang dipakai.
export function findBom(data: StoreData, productId: string): BillOfMaterials | undefined {
  const activeBoms = data.billOfMaterials.filter((item) => item.productId === productId && item.status === "Active");
  return activeBoms.find((item) => item.isDefault) ?? activeBoms[0];
}

// Ledakkan kebutuhan BOM sampai bahan mentah, rekursif per level.
// Baris doNotExplode berhenti di komponennya: kebutuhan dicatat sebagai
// komponen itu sendiri (item stok utuh), bukan bahan mentah di bawahnya.
// Komponen phantom selalu dipecah sampai bahan mentah karena tidak distok.
export function explodeBom(data: StoreData, bom: BillOfMaterials, productQty: number): RawNeed[] {
  const totals = new Map<string, number>();
  for (const line of bom.lines) {
    const needed = materialNeed(line.quantity, line.wastePercent, productQty);
    if (line.componentProductId && !line.doNotExplode) {
      const childBom = findBom(data, line.componentProductId);
      if (childBom) {
        for (const childNeed of explodeBom(data, childBom, needed)) {
          totals.set(childNeed.materialId, (totals.get(childNeed.materialId) ?? 0) + childNeed.quantity);
        }
        continue;
      }
    }
    if (line.componentProductId && line.doNotExplode) {
      totals.set(line.componentProductId, (totals.get(line.componentProductId) ?? 0) + needed);
      continue;
    }
    if (line.materialId) totals.set(line.materialId, (totals.get(line.materialId) ?? 0) + needed);
  }
  return [...totals.entries()].map(([materialId, quantity]) => ({ materialId, quantity }));
}

// Biaya material satu unit produk dari ledakan BOM.
// Kebutuhan doNotExplode yang berupa produk dinilai dari harga produknya.
export function materialCostPerUnit(data: StoreData, productId: string): number {
  const bom = findBom(data, productId);
  if (!bom) return 0;
  let total = 0;
  for (const need of explodeBom(data, bom, 1)) {
    const material = data.materials.find((item) => item.id === need.materialId);
    if (material) {
      total += need.quantity * material.price;
      continue;
    }
    const product = data.products.find((item) => item.id === need.materialId);
    if (product) total += need.quantity * product.price;
  }
  return Math.round(total);
}

// Biaya proses satu unit: routing produk sendiri digulung dengan routing komponen.
export function processCostPerUnit(data: StoreData, productId: string): number {
  return rolledProcessCost(data, productId, new Set<string>());
}

// Biaya satu operasi: menit operasi kali tarif work center-nya.
// Tarif per jam work center dipakai bila ada; bila tidak, tarif cadangan per menit.
function operationCost(data: StoreData, workCenterName: string, minutes: number): number {
  const center = (data.workCenters ?? []).find((item) => item.name === workCenterName);
  if (center?.hourlyRate) return (minutes * center.hourlyRate) / 60;
  return minutes * laborRatePerMinute;
}

// Gulung biaya proses rekursif, satu produk hanya dihitung sekali per jalur.
// Komponen phantom digulung dari routing di bawahnya, komponen doNotExplode
// tidak digulung karena dikeluarkan utuh dari stok.
function rolledProcessCost(data: StoreData, productId: string, visited: Set<string>): number {
  if (visited.has(productId)) return 0;
  visited.add(productId);
  const bom = findBom(data, productId);
  if (!bom) return 0;
  const routing = data.routings.find((item) => item.id === bom.routingId);
  let total = 0;
  for (const operation of routing?.operations ?? []) {
    total += operationCost(data, operation.workCenter, operation.setupMinutes + operation.runMinutes);
  }
  for (const line of bom.lines) {
    if (!line.componentProductId || line.doNotExplode) continue;
    const childNeed = materialNeed(line.quantity, line.wastePercent, 1);
    total += childNeed * rolledProcessCost(data, line.componentProductId, visited);
  }
  return Math.round(total);
}

// Rincian HPP satu unit: material, proses, subkon, overhead, pemulihan scrap, total.
export interface HppBreakdown {
  materialCost: number;
  processCost: number;
  subcontractCost: number;
  overheadCost: number;
  scrapRecovery: number;
  totalCost: number;
}

// Nilai pemulihan hasil sampingan satu unit produk dari baris scrap BOM-nya.
export function scrapRecoveryPerUnit(data: StoreData, productId: string): number {
  const bom = findBom(data, productId);
  if (!bom) return 0;
  let total = 0;
  for (const line of bom.scrapLines ?? []) {
    const material = data.materials.find((item) => item.id === line.materialId);
    if (material) total += (line.quantity * material.price * line.recoveryRatePercent) / 100;
  }
  return Math.round(total);
}

// Hitung HPP per unit satu produk, subkon dihitung dari parameter.
// Nilai pemulihan scrap mengurangi HPP per unit.
export function productHpp(data: StoreData, productId: string, subcontractCostPerUnit: number): HppBreakdown {
  const materialCost = materialCostPerUnit(data, productId);
  const processCost = processCostPerUnit(data, productId);
  const overheadCost = Math.round(((materialCost + processCost + subcontractCostPerUnit) * overheadPercent) / 100);
  const scrapRecovery = scrapRecoveryPerUnit(data, productId);
  return {
    materialCost, processCost, subcontractCost: subcontractCostPerUnit, overheadCost, scrapRecovery,
    totalCost: materialCost + processCost + subcontractCostPerUnit + overheadCost - scrapRecovery
  };
}

// Biaya reject scrap yang terkait dengan satu work order atau PO subkonnya.
export function scrapCost(data: StoreData, workOrder: WorkOrder): number {
  const linkedPoIds = data.purchaseOrders
    .filter((po) => po.lines.some((line) => line.workOrderRef === workOrder.number))
    .map((po) => po.id);
  let total = 0;
  for (const record of data.rejectRecords) {
    if (record.followUp !== "Scrap") continue;
    if (record.sourceId === workOrder.id || linkedPoIds.includes(record.sourceId)) total += record.costImpact;
  }
  return total;
}

// Konsumsi batch stok tertua lebih dulu (FIFO) sejumlah kebutuhan.
// Mengembalikan biaya batch yang benar-benar dikonsumsi.
export function consumeBatches(data: StoreData, materialId: string, quantity: number): number {
  const batches = data.stockBatches
    .filter((item) => item.materialId === materialId && item.remainingQty > 0)
    .sort((a, b) => a.receivedDate.localeCompare(b.receivedDate));
  let remaining = quantity;
  let consumedCost = 0;
  for (const batch of batches) {
    if (remaining <= 0) break;
    const taken = Math.min(batch.remainingQty, remaining);
    batch.remainingQty -= taken;
    consumedCost += taken * batch.costPerUnit;
    remaining -= taken;
  }
  if (remaining > 0) {
    const material = data.materials.find((item) => item.id === materialId);
    consumedCost += remaining * (material?.price ?? 0);
  }
  return Math.round(consumedCost);
}

// Batch tertua yang masih punya sisa untuk satu material.
export function oldestBatch(data: StoreData, materialId: string): string {
  const batches = data.stockBatches
    .filter((item) => item.materialId === materialId && item.remainingQty > 0)
    .sort((a, b) => a.receivedDate.localeCompare(b.receivedDate));
  return batches[0]?.id ?? "";
}

// Actual costing satu work order dari ledakan BOM, proses, subkon, dan overhead.
// Biaya material memakai biaya batch yang dikonsumsi bila sudah diposting,
// bukan harga rata-rata material.
export function actualCosting(data: StoreData, workOrder: WorkOrder): WorkCosting {
  const subcontractPerUnit = workOrder.subcontract?.serviceCostPerUnit ?? 0;
  const breakdown = productHpp(data, workOrder.productId, subcontractPerUnit);
  const postedCost = workOrder.materials.reduce((sum, need) => sum + (need.consumedCost ?? 0), 0);
  const materialCost = postedCost > 0 ? postedCost : breakdown.materialCost * workOrder.quantity;
  const laborCost = breakdown.processCost * workOrder.quantity;
  const subcontractCost = subcontractPerUnit * workOrder.quantity;
  const rejectCost = scrapCost(data, workOrder);
  const overheadCost = Math.round(((materialCost + laborCost + subcontractCost + rejectCost) * overheadPercent) / 100);
  const totalCost = materialCost + laborCost + subcontractCost + rejectCost + overheadCost;
  return {
    materialCost, laborCost, subcontractCost, rejectCost, overheadCost, totalCost,
    costPerUnit: workOrder.quantity > 0 ? Math.round(totalCost / workOrder.quantity) : 0,
    status: workOrder.costing.status
  };
}

// Saldo stok satu item di satu gudang; binCode kosong berarti saldo tanpa bin.
export function stockBalance(data: StoreData, warehouseId: string, itemType: string, itemId: string, binCode = ""): number {
  const row = data.stockBalances.find((item) => item.warehouseId === warehouseId && item.itemType === itemType && item.itemId === itemId && (item.binCode ?? "") === binCode);
  return row?.quantity ?? 0;
}

// Ubah saldo stok satu item di satu gudang, per bin bila binCode diisi.
export function changeBalance(data: StoreData, warehouseId: string, itemType: string, itemId: string, delta: number, binCode = ""): void {
  const row = data.stockBalances.find((item) => item.warehouseId === warehouseId && item.itemType === itemType && item.itemId === itemId && (item.binCode ?? "") === binCode);
  if (row) row.quantity = Math.max(0, row.quantity + delta);
  else data.stockBalances.push({ id: makeId("bal"), warehouseId, itemType, itemId, quantity: Math.max(0, delta), binCode });
}

// Gudang tahap untuk satu level produk pada rantai kitchenware.
export function warehouseForLevel(data: StoreData, level: string | undefined) {
  const code = level === "Row Body" ? "WH-ROW" : level === "Finishing" ? "WH-FNS" : level === "Final" ? "WH-FIN" : "WH-RAW";
  return data.warehouses.find((item) => item.code === code);
}

// Gudang tahap sebelumnya untuk tindak lanjut reject Rework.
export function previousWarehouse(data: StoreData, level: string | undefined) {
  if (level === "Final") return warehouseForLevel(data, "Finishing");
  if (level === "Finishing") return warehouseForLevel(data, "Row Body");
  return warehouseForLevel(data, "Material");
}

// Lokasi stok di vendor subkon; dibuat sekali per vendor.
export function subkonWarehouse(data: StoreData, vendorId: string) {
  const existing = data.warehouses.find((item) => item.kind === "Subkon" && item.vendorId === vendorId);
  if (existing) return existing;
  const vendor = data.vendors.find((item) => item.id === vendorId);
  const warehouse = {
    id: makeId("wh"), name: "Di Subkon (" + (vendor?.name ?? vendorId) + ")",
    code: "SUB-" + vendorId, description: "Barang sedang dikerjakan vendor subkon",
    kind: "Subkon", vendorId
  };
  data.warehouses.push(warehouse);
  return warehouse;
}

// Pindahkan stok antar lokasi dan catat dokumen mutasinya dengan dokumen sumber.
export function moveStock(data: StoreData, fromWarehouseId: string, toWarehouseId: string, itemType: string, itemId: string, quantity: number, notes: string, sourceDocument: string, binCode = ""): void {
  if (quantity <= 0) return;
  if (fromWarehouseId) changeBalance(data, fromWarehouseId, itemType, itemId, -quantity, binCode);
  if (toWarehouseId) changeBalance(data, toWarehouseId, itemType, itemId, quantity, binCode);
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"), fromWarehouseId, toWarehouseId,
    itemType, itemId, quantity, date: todayText(), notes, sourceDocument, binCode, kind: "Transfer"
  });
}

// Mutasi stok antar gudang dengan dokumen mutasi.
export function mutateStock(data: StoreData, fromWarehouseId: string, toWarehouseId: string, itemType: string, itemId: string, quantity: number, notes: string, binCode = ""): boolean {
  if (stockBalance(data, fromWarehouseId, itemType, itemId, binCode) < quantity) return false;
  changeBalance(data, fromWarehouseId, itemType, itemId, -quantity, binCode);
  changeBalance(data, toWarehouseId, itemType, itemId, quantity, binCode);
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"), fromWarehouseId, toWarehouseId,
    itemType, itemId, quantity, date: todayText(), notes, binCode, kind: "Transfer"
  });
  return true;
}

// Stok opname per gudang atau per bin: selisih hasil hitung fisik dicatat
// sebagai dokumen mutasi penyesuaian, bukan perubahan saldo diam-diam.
export function runOpname(data: StoreData, warehouseId: string, itemType: string, itemId: string, countedQuantity: number, notes: string, binCode = ""): void {
  const systemQuantity = stockBalance(data, warehouseId, itemType, itemId, binCode);
  const difference = countedQuantity - systemQuantity;
  const opnameNumber = nextNumber(data, "opname", "OPN");
  changeBalance(data, warehouseId, itemType, itemId, difference, binCode);
  if (difference !== 0) {
    data.stockMutations.push({
      id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"),
      fromWarehouseId: warehouseId, toWarehouseId: warehouseId,
      itemType, itemId, quantity: difference, date: todayText(),
      notes: "Penyesuaian opname " + opnameNumber + (notes ? ": " + notes : ""),
      sourceDocument: opnameNumber, binCode, kind: "Adjustment"
    });
  }
  data.stockOpnames.push({
    id: makeId("opn"), number: opnameNumber, warehouseId, date: todayText(),
    lines: [{ itemType, itemId, binCode, systemQuantity, countedQuantity, difference }], notes
  });
}

// Catat reject dan dampak biayanya: scrap dibebankan, rework dan return tidak.
export function recordReject(data: StoreData, sourceType: string, sourceId: string, itemName: string, goodQuantity: number, rejectQuantity: number, reason: string, followUp: string, unitCost: number): RejectRecord {
  const costImpact = followUp === "Scrap" ? rejectQuantity * unitCost : 0;
  const record: RejectRecord = {
    id: makeId("rej"), sourceType, sourceId, itemName, goodQuantity, rejectQuantity,
    reason, followUp, costImpact, date: todayText()
  };
  data.rejectRecords.push(record);
  return record;
}

// Rilis barang ke vendor subkon: wajib ada bukti dokumen terunggah.
// Pengiriman resmi sebagai dokumen transfer ke lokasi Di Subkon (vendor):
// stok gudang tahap berkurang saat kirim dan berstatus dalam perjalanan
// sampai vendor mengonfirmasi penerimaan.
export function releaseToVendor(data: StoreData, purchaseOrderId: string, proofAttachmentId: string): boolean {
  const po = data.purchaseOrders.find((item) => item.id === purchaseOrderId);
  if (!po || !proofAttachmentId) return false;
  po.released = true;
  po.proofAttachmentId = proofAttachmentId;
  const product = data.products.find((item) => item.name === po.sentItemName);
  const source = product ? warehouseForLevel(data, product.productLevel) : warehouseForLevel(data, "Material");
  const target = subkonWarehouse(data, po.vendorId);
  if (product && source) {
    const transfer = createTransfer(data, {
      fromWarehouseId: source.id, toWarehouseId: target.id, itemType: "Product", itemId: product.id,
      quantity: po.sentQuantity ?? 0, sourceDocument: po.number, purchaseOrderId: po.id,
      notes: "Release to Vendor " + po.number
    }, "System");
    shipTransfer(data, transfer.id, "System");
  }
  po.logs.push("Barang dirilis ke vendor dengan bukti dokumen, transfer dalam perjalanan");
  return true;
}

// Vendor mengonfirmasi penerimaan barang subkon: transfer kirim selesai
// dan stok masuk ke lokasi Di Subkon (vendor).
export function confirmSubconReceipt(data: StoreData, purchaseOrderId: string): boolean {
  const transfer = (data.transferOrders ?? []).find((item) => item.purchaseOrderId === purchaseOrderId && item.status === "In Transit");
  if (!transfer) return false;
  return receiveTransfer(data, transfer.id, transfer.shippedQuantity, "System");
}

// Hasil pencocokan tiga dokumen: PO, penerimaan, dan invoice vendor.
export interface MatchResult {
  status: string;
  poAmount: number;
  receivedAmount: number;
  invoiceAmount: number;
  detail: string;
}

// Hitung 3-Ways Match satu PO: cocok bila jumlah PO, penerimaan, dan invoice sama.
export function threeWayMatch(data: StoreData, purchaseOrderId: string): MatchResult {
  const po = data.purchaseOrders.find((item) => item.id === purchaseOrderId);
  if (!po) return { status: "Mismatch", poAmount: 0, receivedAmount: 0, invoiceAmount: 0, detail: "PO tidak ditemukan" };
  const poAmount = po.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const receivedAmount = po.receipts.reduce((sum, receipt) => sum + receipt.quantity * (po.lines[0]?.unitPrice ?? 0), 0);
  const invoiceAmount = po.vendorInvoiceAmount ?? 0;
  if (!po.vendorInvoiceNumber) {
    return { status: "Mismatch", poAmount, receivedAmount, invoiceAmount, detail: "Invoice vendor belum ada" };
  }
  const matched = poAmount === receivedAmount && receivedAmount === invoiceAmount;
  return {
    status: matched ? "Matched" : "Mismatch", poAmount, receivedAmount, invoiceAmount,
    detail: matched ? "PO, penerimaan, dan invoice vendor cocok" : "Jumlah PO, penerimaan, dan invoice vendor berbeda"
  };
}

// Terima barang subkon: stok setengah jadi bertambah sejumlah yang bagus.
// Tindak lanjut reject dipilih penerima: Rework, Scrap, atau Return.
// Penerimaan terblokir sebelum Release to Vendor dilakukan.
export function receiveSubcontract(data: StoreData, purchaseOrderId: string, goodQuantity: number, rejectQuantity: number, reason: string, followUp = "Return", unitCost?: number): boolean {
  const po = data.purchaseOrders.find((item) => item.id === purchaseOrderId);
  if (!po) return false;
  if (po.poType === "Subkon" && po.released === false) return false;
  po.returnedQuantity = (po.returnedQuantity ?? 0) + goodQuantity;
  po.vendorStatus = (po.returnedQuantity ?? 0) >= (po.sentQuantity ?? 0) ? "Returned" : "Partially Returned";
  po.receipts.push({ id: makeId("rec"), receivedDate: todayText(), itemName: po.sentItemName ?? "", quantity: goodQuantity, rejectQuantity, rejectReason: reason, notes: "Penerimaan subkon" });
  const product = data.products.find((item) => item.name === po.sentItemName);
  const subkonLocation = subkonWarehouse(data, po.vendorId);
  if (product) {
    // Barang yang kembali berarti vendor sudah menerima kiriman sebelumnya.
    confirmSubconReceipt(data, po.id);
    // Perpindahan balik resmi dari Di Subkon ke gudang tahap berikutnya.
    const stageWarehouse = warehouseForLevel(data, product.productLevel);
    if (stageWarehouse) {
      const moved = transferNow(data, {
        fromWarehouseId: subkonLocation.id, toWarehouseId: stageWarehouse.id, itemType: "Product", itemId: product.id,
        quantity: goodQuantity, sourceDocument: po.number, purchaseOrderId: po.id,
        notes: "Receipt subkon " + po.number
      }, "System");
      if (!moved) moveStock(data, subkonLocation.id, stageWarehouse.id, "Product", product.id, goodQuantity, "Receipt subkon " + po.number, po.number);
    }
    if (rejectQuantity > 0 && followUp === "Rework") {
      const backWarehouse = previousWarehouse(data, product.productLevel);
      if (backWarehouse) {
        const moved = transferNow(data, {
          fromWarehouseId: subkonLocation.id, toWarehouseId: backWarehouse.id, itemType: "Product", itemId: product.id,
          quantity: rejectQuantity, sourceDocument: po.number, purchaseOrderId: po.id,
          notes: "Reject Rework " + po.number
        }, "System");
        if (!moved) moveStock(data, subkonLocation.id, backWarehouse.id, "Product", product.id, rejectQuantity, "Reject Rework " + po.number, po.number);
      }
    }
    if (rejectQuantity > 0 && followUp === "Scrap") {
      moveStock(data, subkonLocation.id, "", "Product", product.id, rejectQuantity, "Reject Scrap " + po.number, po.number);
    }
    // Return: barang reject tetap tercatat di lokasi subkon (kembali ke vendor).
  }
  if (rejectQuantity > 0) recordReject(data, "Receipt", po.id, po.sentItemName ?? "", goodQuantity, rejectQuantity, reason, followUp, unitCost ?? po.serviceCostPerUnit ?? 0);
  po.logs.push("Barang subkon diterima: bagus " + goodQuantity + ", reject " + rejectQuantity + " (" + followUp + ")");
  syncWorkOrderReturn(data, po, goodQuantity);
  return true;
}

// Samakan returnedQuantity penugasan subkon di work order dengan penerimaan PO.
function syncWorkOrderReturn(data: StoreData, po: StoreData["purchaseOrders"][number], goodQuantity: number): void {
  const workOrderRef = po.lines[0]?.workOrderRef ?? "";
  const workOrder = data.workOrders.find((item) => item.number === workOrderRef && item.subcontract)
    ?? data.workOrders.find((item) => item.subcontract && item.subcontract.vendorId === po.vendorId && item.subcontract.sentQuantity === (po.sentQuantity ?? 0) && item.subcontract.status !== "Returned");
  if (!workOrder?.subcontract) return;
  workOrder.subcontract.returnedQuantity += goodQuantity;
  workOrder.subcontract.status = workOrder.subcontract.returnedQuantity >= workOrder.subcontract.sentQuantity ? "Returned" : "Partially Returned";
  workOrder.logs.push("Barang subkon kembali: " + goodQuantity + " dari " + po.number);
}

// BOM terkunci bila produknya sudah dipakai work order: isinya tidak boleh
// diubah langsung, perubahan harus lewat versi baru.
export function bomLocked(data: StoreData, bomId: string): boolean {
  const bom = data.billOfMaterials.find((item) => item.id === bomId);
  if (!bom) return false;
  return data.workOrders.some((item) => item.productId === bom.productId);
}

// Buat versi baru dari BOM lama: salinan dengan nomor versi naik satu,
// menjadi default aktif, dan BOM lama tidak lagi default.
export function newBomVersion(data: StoreData, bomId: string, actor: string): BillOfMaterials | undefined {
  const oldBom = data.billOfMaterials.find((item) => item.id === bomId);
  if (!oldBom) return undefined;
  const versionNumber = Number.parseFloat(oldBom.version) || 1;
  const nextVersion = (Math.floor(versionNumber) + 1).toFixed(1);
  const newBom: BillOfMaterials = {
    ...oldBom,
    id: makeId("bom"),
    name: oldBom.name.replace(/v[\d.]+$/, "v" + nextVersion),
    version: nextVersion,
    lines: oldBom.lines.map((line) => ({ ...line })),
    scrapLines: (oldBom.scrapLines ?? []).map((line) => ({ ...line })),
    isDefault: true,
    status: "Active",
    createdAt: todayText()
  };
  oldBom.isDefault = false;
  data.billOfMaterials.push(newBom);
  recordAudit(data, actor, "BillOfMaterials", newBom.id, "New Version", "Versi " + nextVersion + " dari " + oldBom.id);
  return newBom;
}

// Alat update BOM: ganti satu komponen di semua BOM aktif yang memakainya.
// Komponen bisa material mentah (materialId) atau produk komponen
// (componentProductId). Mengembalikan jumlah BOM yang berubah.
export function replaceComponent(data: StoreData, oldItemId: string, newItemId: string, actor: string): number {
  let changedCount = 0;
  for (const bom of data.billOfMaterials) {
    if (bom.status !== "Active") continue;
    let bomChanged = false;
    for (const line of bom.lines) {
      if (line.materialId === oldItemId) {
        line.materialId = newItemId;
        bomChanged = true;
      }
      if (line.componentProductId === oldItemId) {
        line.componentProductId = newItemId;
        bomChanged = true;
      }
    }
    if (bomChanged) {
      changedCount += 1;
      recordAudit(data, actor, "BillOfMaterials", bom.id, "Replace Component", oldItemId + " diganti " + newItemId);
    }
  }
  return changedCount;
}
// Hitung BOM aktif yang memakai satu komponen, untuk konfirmasi ganti komponen.
export function countComponentBoms(data: StoreData, itemId: string): number {
  let count = 0;
  for (const bom of data.billOfMaterials) {
    if (bom.status !== "Active") continue;
    if (bom.lines.some((line) => line.materialId === itemId || line.componentProductId === itemId)) count += 1;
  }
  return count;
}

// Jadikan satu BOM sebagai default aktif untuk produknya; BOM lain
// untuk produk yang sama tidak lagi default.
export function setDefaultBom(data: StoreData, bomId: string, actor: string): boolean {
  const target = data.billOfMaterials.find((item) => item.id === bomId);
  if (!target || target.status !== "Active") return false;
  for (const bom of data.billOfMaterials) {
    if (bom.productId === target.productId) bom.isDefault = bom.id === target.id;
  }
  recordAudit(data, actor, "BillOfMaterials", target.id, "Set Default", "Versi " + target.version + " menjadi default");
  return true;
}

// Masukan pembuatan dokumen transfer.
export interface TransferInput {
  fromWarehouseId: string;
  toWarehouseId: string;
  itemType: string;
  itemId: string;
  quantity: number;
  binCode?: string;
  toBinCode?: string;
  sourceDocument?: string;
  workOrderId?: string;
  purchaseOrderId?: string;
  notes?: string;
}

// Buat dokumen transfer berstatus Draft; stok belum berubah.
export function createTransfer(data: StoreData, input: TransferInput, actor: string): TransferOrder {
  data.transferOrders = data.transferOrders ?? [];
  const transfer: TransferOrder = {
    id: makeId("trf"), number: nextNumber(data, "transfer", "TRF"),
    fromWarehouseId: input.fromWarehouseId, toWarehouseId: input.toWarehouseId,
    itemType: input.itemType, itemId: input.itemId, binCode: input.binCode ?? "", toBinCode: input.toBinCode ?? "",
    shippedQuantity: input.quantity, receivedQuantity: 0, differenceQuantity: 0,
    status: "Draft", sourceDocument: input.sourceDocument,
    workOrderId: input.workOrderId, purchaseOrderId: input.purchaseOrderId,
    notes: input.notes ?? "", createdAt: todayText(), logs: ["Transfer dibuat"]
  };
  data.transferOrders.push(transfer);
  recordAudit(data, actor, "TransferOrder", transfer.id, "Create", transfer.number);
  return transfer;
}

// Kirim transfer: stok gudang asal berkurang, status menjadi In Transit.
// Gudang tujuan belum bertambah sampai penerimaan dicatat.
export function shipTransfer(data: StoreData, transferId: string, actor: string): boolean {
  const transfer = (data.transferOrders ?? []).find((item) => item.id === transferId);
  if (!transfer || transfer.status !== "Draft") return false;
  if (stockBalance(data, transfer.fromWarehouseId, transfer.itemType, transfer.itemId, transfer.binCode ?? "") < transfer.shippedQuantity) return false;
  changeBalance(data, transfer.fromWarehouseId, transfer.itemType, transfer.itemId, -transfer.shippedQuantity, transfer.binCode ?? "");
  transfer.status = "In Transit";
  transfer.logs.push("Dikirim " + transfer.shippedQuantity + " dari gudang asal");
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"),
    fromWarehouseId: transfer.fromWarehouseId, toWarehouseId: transfer.toWarehouseId,
    itemType: transfer.itemType, itemId: transfer.itemId, quantity: transfer.shippedQuantity,
    date: todayText(), notes: "Kirim transfer " + transfer.number,
    sourceDocument: transfer.sourceDocument ?? transfer.number, binCode: transfer.binCode ?? "",
    kind: "Transfer Out", transferId: transfer.id
  });
  recordAudit(data, actor, "TransferOrder", transfer.id, "Ship", transfer.number);
  return true;
}

// Terima transfer: stok gudang tujuan bertambah sejumlah yang diterima,
// selisih kirim vs terima tercatat pada dokumen.
export function receiveTransfer(data: StoreData, transferId: string, receivedQuantity: number, actor: string): boolean {
  const transfer = (data.transferOrders ?? []).find((item) => item.id === transferId);
  if (!transfer || transfer.status !== "In Transit") return false;
  transfer.receivedQuantity = receivedQuantity;
  transfer.differenceQuantity = transfer.shippedQuantity - receivedQuantity;
  transfer.status = "Received";
  // Stok tujuan masuk ke bin tujuan bila diisi, selain itu bin asal.
  changeBalance(data, transfer.toWarehouseId, transfer.itemType, transfer.itemId, receivedQuantity, transfer.toBinCode || transfer.binCode || "");
  transfer.logs.push("Diterima " + receivedQuantity + ", selisih " + transfer.differenceQuantity);
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"),
    fromWarehouseId: transfer.fromWarehouseId, toWarehouseId: transfer.toWarehouseId,
    itemType: transfer.itemType, itemId: transfer.itemId, quantity: receivedQuantity,
    date: todayText(), notes: "Terima transfer " + transfer.number,
    sourceDocument: transfer.sourceDocument ?? transfer.number, binCode: transfer.binCode ?? "",
    kind: "Transfer In", transferId: transfer.id
  });
  recordAudit(data, actor, "TransferOrder", transfer.id, "Receive", transfer.number);
  return true;
}

// Batalkan transfer. Draft dibatalkan tanpa perubahan stok; In Transit
// mengembalikan stok kiriman ke gudang asal.
export function cancelTransfer(data: StoreData, transferId: string, actor: string): boolean {
  const transfer = (data.transferOrders ?? []).find((item) => item.id === transferId);
  if (!transfer || transfer.status === "Received" || transfer.status === "Cancelled") return false;
  if (transfer.status === "In Transit") {
    changeBalance(data, transfer.fromWarehouseId, transfer.itemType, transfer.itemId, transfer.shippedQuantity, transfer.binCode ?? "");
    data.stockMutations.push({
      id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"),
      fromWarehouseId: transfer.toWarehouseId, toWarehouseId: transfer.fromWarehouseId,
      itemType: transfer.itemType, itemId: transfer.itemId, quantity: transfer.shippedQuantity,
      date: todayText(), notes: "Pembatalan transfer " + transfer.number + ", stok kembali ke asal",
      sourceDocument: transfer.sourceDocument ?? transfer.number, binCode: transfer.binCode ?? "",
      kind: "Transfer Cancel", transferId: transfer.id
    });
  }
  transfer.status = "Cancelled";
  transfer.logs.push("Transfer dibatalkan");
  recordAudit(data, actor, "TransferOrder", transfer.id, "Cancel", transfer.number);
  return true;
}

// Perpindahan langsung: buat, kirim, dan terima penuh dalam satu langkah.
export function transferNow(data: StoreData, input: TransferInput, actor: string): TransferOrder | undefined {
  const transfer = createTransfer(data, input, actor);
  if (!shipTransfer(data, transfer.id, actor)) {
    cancelTransfer(data, transfer.id, actor);
    return undefined;
  }
  receiveTransfer(data, transfer.id, input.quantity, actor);
  return transfer;
}

// Kuantitas dalam perjalanan menuju satu gudang untuk satu item.
export function inTransitQuantity(data: StoreData, warehouseId: string, itemType: string, itemId: string): number {
  let total = 0;
  for (const transfer of data.transferOrders ?? []) {
    if (transfer.status !== "In Transit") continue;
    if (transfer.toWarehouseId === warehouseId && transfer.itemType === itemType && transfer.itemId === itemId) {
      total += transfer.shippedQuantity - transfer.receivedQuantity;
    }
  }
  return total;
}

