// Multi-level BOM, HPP per level, gudang, subkon, dan reject.
import type { BillOfMaterials, RejectRecord, StoreData, WorkCosting, WorkOrder } from "@/types/models";
import { materialNeed } from "./calculations";
import { makeId, nextNumber, todayText } from "./store";

// Tarif tenaga kerja per menit untuk HPP proses.
export const laborRatePerMinute = 1000;

// Persentase overhead dari biaya material dan proses.
export const overheadPercent = 10;

// Satu baris kebutuhan bahan mentah hasil ledakan BOM.
export interface RawNeed {
  materialId: string;
  quantity: number;
}

// Cari BOM aktif untuk satu produk.
export function findBom(data: StoreData, productId: string): BillOfMaterials | undefined {
  return data.billOfMaterials.find((item) => item.productId === productId && item.status === "Active");
}

// Ledakkan kebutuhan BOM sampai bahan mentah, rekursif per level.
export function explodeBom(data: StoreData, bom: BillOfMaterials, productQty: number): RawNeed[] {
  const totals = new Map<string, number>();
  for (const line of bom.lines) {
    const needed = materialNeed(line.quantity, line.wastePercent, productQty);
    if (line.componentProductId) {
      const childBom = findBom(data, line.componentProductId);
      if (childBom) {
        for (const childNeed of explodeBom(data, childBom, needed)) {
          totals.set(childNeed.materialId, (totals.get(childNeed.materialId) ?? 0) + childNeed.quantity);
        }
        continue;
      }
    }
    if (line.materialId) totals.set(line.materialId, (totals.get(line.materialId) ?? 0) + needed);
  }
  return [...totals.entries()].map(([materialId, quantity]) => ({ materialId, quantity }));
}

// Biaya material satu unit produk dari ledakan BOM.
export function materialCostPerUnit(data: StoreData, productId: string): number {
  const bom = findBom(data, productId);
  if (!bom) return 0;
  let total = 0;
  for (const need of explodeBom(data, bom, 1)) {
    const material = data.materials.find((item) => item.id === need.materialId);
    if (material) total += need.quantity * material.price;
  }
  return Math.round(total);
}

// Biaya proses satu unit: routing produk sendiri digulung dengan routing komponen.
export function processCostPerUnit(data: StoreData, productId: string): number {
  return rolledProcessCost(data, productId, new Set<string>());
}

// Gulung biaya proses rekursif, satu produk hanya dihitung sekali per jalur.
function rolledProcessCost(data: StoreData, productId: string, visited: Set<string>): number {
  if (visited.has(productId)) return 0;
  visited.add(productId);
  const bom = findBom(data, productId);
  if (!bom) return 0;
  const routing = data.routings.find((item) => item.id === bom.routingId);
  const ownMinutes = routing ? routing.operations.reduce((sum, op) => sum + op.setupMinutes + op.runMinutes, 0) : 0;
  let total = ownMinutes * laborRatePerMinute;
  for (const line of bom.lines) {
    if (!line.componentProductId) continue;
    const childNeed = materialNeed(line.quantity, line.wastePercent, 1);
    total += childNeed * rolledProcessCost(data, line.componentProductId, visited);
  }
  return Math.round(total);
}

// Rincian HPP satu unit: material, proses, subkon, overhead, total.
export interface HppBreakdown {
  materialCost: number;
  processCost: number;
  subcontractCost: number;
  overheadCost: number;
  totalCost: number;
}

// Hitung HPP per unit satu produk, subkon dihitung dari parameter.
export function productHpp(data: StoreData, productId: string, subcontractCostPerUnit: number): HppBreakdown {
  const materialCost = materialCostPerUnit(data, productId);
  const processCost = processCostPerUnit(data, productId);
  const overheadCost = Math.round(((materialCost + processCost + subcontractCostPerUnit) * overheadPercent) / 100);
  return {
    materialCost, processCost, subcontractCost: subcontractCostPerUnit, overheadCost,
    totalCost: materialCost + processCost + subcontractCostPerUnit + overheadCost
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

// Saldo stok satu item di satu gudang.
export function stockBalance(data: StoreData, warehouseId: string, itemType: string, itemId: string): number {
  const row = data.stockBalances.find((item) => item.warehouseId === warehouseId && item.itemType === itemType && item.itemId === itemId);
  return row?.quantity ?? 0;
}

// Ubah saldo stok satu item di satu gudang.
export function changeBalance(data: StoreData, warehouseId: string, itemType: string, itemId: string, delta: number): void {
  const row = data.stockBalances.find((item) => item.warehouseId === warehouseId && item.itemType === itemType && item.itemId === itemId);
  if (row) row.quantity = Math.max(0, row.quantity + delta);
  else data.stockBalances.push({ id: makeId("bal"), warehouseId, itemType, itemId, quantity: Math.max(0, delta) });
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
export function moveStock(data: StoreData, fromWarehouseId: string, toWarehouseId: string, itemType: string, itemId: string, quantity: number, notes: string, sourceDocument: string): void {
  if (quantity <= 0) return;
  if (fromWarehouseId) changeBalance(data, fromWarehouseId, itemType, itemId, -quantity);
  if (toWarehouseId) changeBalance(data, toWarehouseId, itemType, itemId, quantity);
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"), fromWarehouseId, toWarehouseId,
    itemType, itemId, quantity, date: todayText(), notes, sourceDocument
  });
}

// Mutasi stok antar gudang dengan dokumen mutasi.
export function mutateStock(data: StoreData, fromWarehouseId: string, toWarehouseId: string, itemType: string, itemId: string, quantity: number, notes: string): boolean {
  if (stockBalance(data, fromWarehouseId, itemType, itemId) < quantity) return false;
  changeBalance(data, fromWarehouseId, itemType, itemId, -quantity);
  changeBalance(data, toWarehouseId, itemType, itemId, quantity);
  data.stockMutations.push({
    id: makeId("mut"), number: nextNumber(data, "mutation", "MUT"), fromWarehouseId, toWarehouseId,
    itemType, itemId, quantity, date: todayText(), notes
  });
  return true;
}

// Stok opname: samakan saldo sistem dengan hasil hitung fisik.
export function runOpname(data: StoreData, warehouseId: string, itemType: string, itemId: string, countedQuantity: number, notes: string): void {
  const systemQuantity = stockBalance(data, warehouseId, itemType, itemId);
  changeBalance(data, warehouseId, itemType, itemId, countedQuantity - systemQuantity);
  data.stockOpnames.push({
    id: makeId("opn"), number: nextNumber(data, "opname", "OPN"), warehouseId, date: todayText(),
    lines: [{ itemType, itemId, systemQuantity, countedQuantity, difference: countedQuantity - systemQuantity }], notes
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
// Barang tercatat keluar dari gudang tahapnya ke lokasi Di Subkon (vendor).
export function releaseToVendor(data: StoreData, purchaseOrderId: string, proofAttachmentId: string): boolean {
  const po = data.purchaseOrders.find((item) => item.id === purchaseOrderId);
  if (!po || !proofAttachmentId) return false;
  po.released = true;
  po.proofAttachmentId = proofAttachmentId;
  const product = data.products.find((item) => item.name === po.sentItemName);
  const source = product ? warehouseForLevel(data, product.productLevel) : warehouseForLevel(data, "Material");
  const target = subkonWarehouse(data, po.vendorId);
  if (product && source) {
    moveStock(data, source.id, target.id, "Product", product.id, po.sentQuantity ?? 0, "Release to Vendor " + po.number, po.number);
  }
  po.logs.push("Barang dirilis ke vendor dengan bukti dokumen");
  return true;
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
    // Barang bagus kembali ke gudang tahap produknya dari lokasi subkon.
    const stageWarehouse = warehouseForLevel(data, product.productLevel);
    if (stageWarehouse) moveStock(data, subkonLocation.id, stageWarehouse.id, "Product", product.id, goodQuantity, "Receipt subkon " + po.number, po.number);
    if (rejectQuantity > 0 && followUp === "Rework") {
      const backWarehouse = previousWarehouse(data, product.productLevel);
      if (backWarehouse) moveStock(data, subkonLocation.id, backWarehouse.id, "Product", product.id, rejectQuantity, "Reject Rework " + po.number, po.number);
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
