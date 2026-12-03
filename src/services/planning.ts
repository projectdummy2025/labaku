// Perencanaan MRP berjenjang: kebutuhan bersih, work order anak, kapasitas.
import type { StoreData, WorkOrder } from "@/types/models";
import { materialNeed } from "./calculations";
import { actualCosting, explodeBom, findBom } from "./multiBom";
import { makeId, nextNumber, todayText } from "./store";
import { availableStock } from "./warehouse";

// Satu baris kebutuhan bersih komponen setengah jadi.
export interface NetNeed {
  productId: string;
  grossQty: number;
  availableQty: number;
  inTransitQty: number;
  netQty: number;
}

// Stok tersedia produk setengah jadi di semua gudang: stok fisik
// dikurangi reservasi aktif, bukan stok fisik mentah.
function productStock(data: StoreData, productId: string): number {
  let total = 0;
  for (const warehouse of data.warehouses) {
    total += availableStock(data, warehouse.id, "Product", productId);
  }
  return total;
}

// Kuantitas dalam perjalanan: PO row body terbuka dan subkon belum kembali.
function transitStock(data: StoreData, productId: string): number {
  const product = data.products.find((item) => item.id === productId);
  if (!product) return 0;
  let total = 0;
  for (const po of data.purchaseOrders) {
    if (po.status === "Completed" || po.status === "Cancelled") continue;
    if (po.poType === "RowBody") {
      for (const line of po.lines) {
        if (line.itemName === product.name) total += line.quantity;
      }
    }
    if (po.poType === "Subkon" && po.sentItemName === product.name) {
      total += (po.sentQuantity ?? 0) - (po.returnedQuantity ?? 0);
    }
  }
  return total;
}

// Hitung kebutuhan bersih tiap komponen produk untuk membuat sejumlah produk induk.
// Komponen phantom tidak dinetkan terhadap stok karena tidak distok:
// kebutuhannya dipecah lagi ke komponen di bawahnya.
// Baris doNotExplode dinetkan terhadap stok komponen itu sendiri (item utuh).
export function netRequirements(data: StoreData, productId: string, productQty: number): NetNeed[] {
  const bom = findBom(data, productId);
  if (!bom) return [];
  const needs: NetNeed[] = [];
  for (const line of bom.lines) {
    if (!line.componentProductId) continue;
    const grossQty = Math.ceil(materialNeed(line.quantity, line.wastePercent, productQty));
    const childBom = findBom(data, line.componentProductId);
    if (childBom?.isPhantom && !line.doNotExplode) {
      needs.push(...netRequirements(data, line.componentProductId, grossQty));
      continue;
    }
    const availableQty = productStock(data, line.componentProductId);
    const inTransitQty = transitStock(data, line.componentProductId);
    needs.push({
      productId: line.componentProductId, grossQty, availableQty, inTransitQty,
      netQty: Math.max(0, grossQty - availableQty - inTransitQty)
    });
  }
  return needs;
}

// Buat work order anak untuk komponen yang kebutuhan bersihnya lebih dari nol.
// Komponen phantom tidak pernah dibuatkan work order anak.
export function planChildOrders(data: StoreData, parentOrder: WorkOrder): WorkOrder[] {
  const created: WorkOrder[] = [];
  for (const need of netRequirements(data, parentOrder.productId, parentOrder.quantity)) {
    if (need.netQty <= 0) continue;
    const childBom = findBom(data, need.productId);
    if (childBom?.isPhantom) continue;
    const routing = childBom ? data.routings.find((item) => item.id === childBom.routingId) : undefined;
    const child: WorkOrder = {
      id: makeId("wo"), number: nextNumber(data, "workOrder", "WO"), orderId: parentOrder.orderId,
      parentWorkOrderId: parentOrder.id, productId: need.productId, quantity: need.netQty,
      priority: parentOrder.priority, plannedDate: parentOrder.plannedDate,
      operations: (routing?.operations ?? []).map((operation) => ({ name: operation.name, workCenter: operation.workCenter, status: "Not Started", startedAt: "", endedAt: "" })),
      materials: (childBom ? explodeBom(data, childBom, need.netQty) : []).map((raw) => ({ materialId: raw.materialId, requiredQty: Math.ceil(raw.quantity), issuedQty: 0, status: "Pending" })),
      costing: { materialCost: 0, laborCost: 0, subcontractCost: 0, rejectCost: 0, overheadCost: 0, totalCost: 0, costPerUnit: 0, status: "Open" },
      productionMode: parentOrder.productionMode ?? "MTO",
      status: "Ready to Process", createdBy: parentOrder.createdBy, createdAt: todayText(),
      logs: ["Work order anak dibuat dari " + parentOrder.number + " (kebutuhan bersih " + need.netQty + ")"]
    };
    child.costing = actualCosting(data, child);
    data.workOrders.push(child);
    created.push(child);
    // Rencanakan lagi satu level di bawahnya agar rantai tiga lapis terpenuhi.
    created.push(...planChildOrders(data, child));
  }
  return created;
}

// Beban menit per work center dari work order yang belum selesai.
export interface CenterLoad {
  workCenter: string;
  loadMinutes: number;
  dailyMinutes: number;
  loadPercent: number;
}

// Hitung beban kapasitas sederhana per work center.
export function workCenterLoads(data: StoreData): CenterLoad[] {
  const loads = new Map<string, number>();
  for (const workOrder of data.workOrders) {
    if (workOrder.status === "Completed" || workOrder.status === "Cancelled") continue;
    const bom = findBom(data, workOrder.productId);
    const routing = bom ? data.routings.find((item) => item.id === bom.routingId) : undefined;
    if (!routing) continue;
    for (const operation of routing.operations) {
      const minutes = operation.setupMinutes + operation.runMinutes * workOrder.quantity;
      loads.set(operation.workCenter, (loads.get(operation.workCenter) ?? 0) + minutes);
    }
  }
  return [...loads.entries()].map(([workCenter, loadMinutes]) => {
    const center = (data.workCenters ?? []).find((item) => item.name === workCenter);
    const dailyMinutes = center?.dailyMinutes ?? 480;
    return { workCenter, loadMinutes, dailyMinutes, loadPercent: Math.round((loadMinutes / dailyMinutes) * 100) };
  });
}
