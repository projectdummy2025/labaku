// Satu endpoint aksi untuk semua mutasi. Wajib login dan izin modul diperiksa.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { canUser, sessionCookie, sessionUser } from "@/services/auth";
import { adjustStock, approveQuote, approveRfq, changeOrderStatus, changeWorkOrderStatus, completeCustomRequest, confirmOrder, createMaterialRequest, createOrderInvoice, deleteEntity, verifyPayment } from "@/services/workflow";
import { actualCosting, bomLocked, cancelTransfer, changeBalance, createTransfer, explodeBom, findBom, mutateStock, newBomVersion, receiveSubcontract, receiveTransfer, recordReject, releaseToVendor, replaceComponent, runOpname, setDefaultBom, shipTransfer, warehouseForLevel } from "@/services/multiBom";
import { releaseReservation, reserveStock } from "@/services/warehouse";
import { markRead, scanDueInvoices, scanLowStock, triggerNotification } from "@/services/notifications";
import { recordAudit } from "@/services/audit";
import { applyOpname, cancelBulk, confirmOpnameMapping, createBulkUpload, createOpnameUpload, importBulk, normalizeBulk, saveBulkDraft, saveOpnameDraft } from "@/services/materialUpload";
import { cancelOpname } from "@/services/materialRules";
import { applyVendor, findVendor, validVendor, type VendorInput } from "@/services/vendorRules";
import { advanceRequest, cancelRequest, startPreparation } from "@/services/requestFlow";
import type { BulkUploadRow, MaterialStockOpnameItem } from "@/types/models";
import { activeRepository, makeId, nextNumber, todayText } from "@/services/store";
import type { BomLine, PurchaseLine, RoutingOperation, SalesLine, ScrapLine, StoreData, WorkOrder } from "@/types/models";

// Baca angka dari payload teks dengan aman.
function num(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// Peta aksi ke modul izin dan jenis aksi izin.
const actionPermissions: Record<string, { moduleName: string; actionName: string }> = {
  createMaterial: { moduleName: "Materials", actionName: "Create" },
  adjustStock: { moduleName: "Materials", actionName: "Edit" },
  createVendor: { moduleName: "Procurement", actionName: "Create" },
  updateVendor: { moduleName: "Procurement", actionName: "Edit" },
  deleteVendor: { moduleName: "Procurement", actionName: "Delete" },
  requestAction: { moduleName: "Manufacturing", actionName: "Edit" },
  createCustomer: { moduleName: "Sales", actionName: "Create" },
  createProduct: { moduleName: "Materials", actionName: "Create" },
  createBom: { moduleName: "Manufacturing", actionName: "Create" },
  createRouting: { moduleName: "Manufacturing", actionName: "Create" },
  createRfq: { moduleName: "Sales", actionName: "Create" },
  approveRfq: { moduleName: "Sales", actionName: "Edit" },
  approveQuote: { moduleName: "Sales", actionName: "Edit" },
  updateQuoteLines: { moduleName: "Sales", actionName: "Edit" },
  confirmOrder: { moduleName: "Sales", actionName: "Edit" },
  createInvoice: { moduleName: "Sales", actionName: "Create" },
  verifyPayment: { moduleName: "Sales", actionName: "Edit" },
  voidInvoice: { moduleName: "Sales", actionName: "Edit" },
  sendInvoice: { moduleName: "Sales", actionName: "Edit" },
  workOrderAction: { moduleName: "Manufacturing", actionName: "Edit" },
  createMaterialRequest: { moduleName: "Manufacturing", actionName: "Create" },
  createPurchaseOrder: { moduleName: "Procurement", actionName: "Create" },
  addReceipt: { moduleName: "Procurement", actionName: "Edit" },
  setPurchaseStatus: { moduleName: "Procurement", actionName: "Edit" },
  approvePurchaseOrder: { moduleName: "Procurement", actionName: "Edit" },
  saveVendorInvoice: { moduleName: "Procurement", actionName: "Edit" },
  releaseToVendor: { moduleName: "Procurement", actionName: "Edit" },
  setOrderStatus: { moduleName: "Sales", actionName: "Edit" },
  updateShipment: { moduleName: "Sales", actionName: "Edit" },
  createProductFromRequest: { moduleName: "Sales", actionName: "Create" },
  completeCustomRequest: { moduleName: "Sales", actionName: "Edit" },
  toggleNotification: { moduleName: "Administration", actionName: "Edit" },
  createCurrency: { moduleName: "Administration", actionName: "Create" },
  createExchangeRate: { moduleName: "Administration", actionName: "Create" },
  createUserGroup: { moduleName: "Administration", actionName: "Create" },
  createUser: { moduleName: "Administration", actionName: "Create" },
  updateCompany: { moduleName: "Administration", actionName: "Edit" },
  deleteEntity: { moduleName: "Administration", actionName: "Delete" },
  createWarehouse: { moduleName: "Materials", actionName: "Create" },
  mutateStock: { moduleName: "Materials", actionName: "Edit" },
  runOpname: { moduleName: "Materials", actionName: "Edit" },
  createSubkonPo: { moduleName: "Procurement", actionName: "Create" },
  createRowBodyPo: { moduleName: "Procurement", actionName: "Create" },
  receiveSubcontract: { moduleName: "Procurement", actionName: "Edit" },
  assignSubcontract: { moduleName: "Manufacturing", actionName: "Edit" },
  recordReject: { moduleName: "Manufacturing", actionName: "Edit" },
  createStockWorkOrder: { moduleName: "Manufacturing", actionName: "Create" },
  receiveRowBody: { moduleName: "Procurement", actionName: "Edit" },
  markNotificationRead: { moduleName: "Materials", actionName: "View" },
  scanNotifications: { moduleName: "Materials", actionName: "View" },
  createTransfer: { moduleName: "Materials", actionName: "Create" },
  shipTransfer: { moduleName: "Materials", actionName: "Edit" },
  receiveTransfer: { moduleName: "Materials", actionName: "Edit" },
  cancelTransfer: { moduleName: "Materials", actionName: "Edit" },
  reserveStock: { moduleName: "Materials", actionName: "Create" },
  releaseReservation: { moduleName: "Materials", actionName: "Edit" },
  newBomVersion: { moduleName: "Manufacturing", actionName: "Create" },
  setDefaultBom: { moduleName: "Manufacturing", actionName: "Edit" },
  replaceComponent: { moduleName: "Manufacturing", actionName: "Edit" },
  updateBom: { moduleName: "Manufacturing", actionName: "Edit" },
  updateWorkCenterRate: { moduleName: "Manufacturing", actionName: "Edit" },
  createBulkUpload: { moduleName: "Materials", actionName: "Create" },
  normalizeBulkUpload: { moduleName: "Materials", actionName: "Edit" },
  saveBulkDraft: { moduleName: "Materials", actionName: "Edit" },
  importBulkUpload: { moduleName: "Materials", actionName: "Edit" },
  cancelBulkUpload: { moduleName: "Materials", actionName: "Edit" },
  createOpnameUpload: { moduleName: "Materials", actionName: "Create" },
  confirmOpnameMapping: { moduleName: "Materials", actionName: "Edit" },
  saveOpnameDraft: { moduleName: "Materials", actionName: "Edit" },
  applyMaterialOpname: { moduleName: "Materials", actionName: "Edit" },
  cancelMaterialOpname: { moduleName: "Materials", actionName: "Edit" }
};

// Parse baris multi-baris dari payload JSON; kosong bila tidak ada.
function parseLines<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Baca isian form vendor dari payload teks.
function vendorInput(p: Record<string, string>): VendorInput {
  return {
    name: p.name ?? "", alias: p.alias ?? "", status: p.status || "Active",
    picName: p.picName ?? "", picEmail: p.picEmail ?? "", picPhone: p.picPhone ?? "",
    country: p.country ?? "", address: p.address ?? "",
    registrationType: p.registrationType ?? "",
    registrationNumber: p.registrationNumber ?? "", taxNumber: p.taxNumber ?? ""
  };
}

// Jalankan satu aksi mutasi di dalam transaksi data.
function runAction(data: StoreData, action: string, p: Record<string, string>, actor: string): boolean {
  switch (action) {
    case "createMaterial":
      data.materials.push({ id: makeId("mat"), name: p.name, code: p.code?.trim() ? p.code : nextNumber(data, "materialCode", "MAT"), unit: p.unit, vendorId: p.vendorId ?? "", price: num(p.price, 0), stockQty: 0, lowStockThreshold: num(p.lowStockThreshold, 0), abcClass: p.abcClass || "C", description: p.description ?? "", status: "Active", categoryId: p.categoryId ?? "", materialType: p.materialType ?? "raw" });
      return true;
    case "adjustStock":
      return adjustStock(data, p.materialId, num(p.delta, 0), p.notes ?? "");
    case "createVendor": {
      // Hanya Company Name dan Status yang wajib, sesuai temuan menu Vendors.
      const input = vendorInput(p);
      if (!validVendor(input)) return false;
      const vendor = { id: makeId("ven"), name: "", alias: "", picName: "", picEmail: "", picPhone: "", email: "", phone: "", country: "", address: "", registrationType: "", registrationNumber: "", taxNumber: "", status: "Active" as const };
      applyVendor(vendor, input);
      data.vendors.push(vendor);
      return true;
    }
    case "updateVendor": {
      const vendor = findVendor(data, p.id);
      const input = vendorInput(p);
      if (!vendor || !validVendor(input)) return false;
      applyVendor(vendor, input);
      return true;
    }
    case "deleteVendor":
      // Vendor yang masih dirujuk tetap ditolak dihapus.
      return deleteEntity(data, "vendors", p.id);
    case "requestAction":
      // Transisi Material Request: persiapan, pembatalan, atau tahap lanjut.
      if (p.transition === "start") return startPreparation(data, p.id);
      if (p.transition === "cancel") return cancelRequest(data, p.id);
      return advanceRequest(data, p.id);
    case "createCustomer":
      data.customers.push({ id: makeId("cus"), name: p.name, email: p.email ?? "", phone: p.phone ?? "", country: p.country ?? "", address: p.address ?? "", tag: p.tag ?? "", identifierType: p.identifierType ?? "", identifierNumber: p.identifierNumber ?? "", screeningStatus: "Not Screened", persons: p.personName ? [{ name: p.personName, email: p.personEmail ?? "", phone: p.personPhone ?? "", position: p.personPosition ?? "" }] : [], status: "Active" });
      return true;
    case "createProduct":
      data.products.push({ id: makeId("prd"), name: p.name, sku: p.sku, category: p.category, price: num(p.price, 0), leadTimeDays: num(p.leadTimeDays, 0), minimumOrder: num(p.minimumOrder, 1), source: "Manufactured", productionMode: p.productionMode || "MTO", productLevel: p.productLevel || "Final", description: p.description ?? "", materialNote: p.materialNote ?? "", dimensions: p.dimensions ?? "", weight: p.weight ?? "", status: "Active" });
      return true;
    case "createBom": {
      const lines = parseLines<BomLine>(p.linesJson);
      data.billOfMaterials.push({ id: makeId("bom"), name: p.name, productId: p.productId, version: p.version || "1.0", routingId: p.routingId ?? "", lines: lines.length > 0 ? lines : [{ materialId: p.materialId, quantity: num(p.quantity, 1), unit: p.unit ?? "", wastePercent: num(p.wastePercent, 0) }], status: "Active", createdAt: todayText() });
      return true;
    }
    case "createRouting": {
      const operations = parseLines<RoutingOperation>(p.linesJson);
      data.routings.push({ id: makeId("rou"), name: p.name, description: p.description ?? "", operations: operations.length > 0 ? operations : [{ name: p.operationName || "Operasi 1", workCenter: p.workCenter ?? "", setupMinutes: num(p.setupMinutes, 0), runMinutes: num(p.runMinutes, 0) }], status: "Active", createdAt: todayText() });
      return true;
    }
    case "createRfq": {
      const lines = parseLines<SalesLine>(p.linesJson);
      const product = data.products.find((item) => item.id === p.productId);
      data.requestsForQuote.push({ id: makeId("rfq"), number: nextNumber(data, "rfq", "RFQ"), customerId: p.customerId, rfqDate: p.rfqDate || todayText(), expectedDeliveryDate: p.expectedDeliveryDate ?? "", source: p.source ?? "", notes: p.notes ?? "", lines: lines.length > 0 ? lines : [{ productId: p.productId, productName: product?.name ?? "", quantity: num(p.quantity, 1), unitPrice: num(p.unitPrice, product?.price ?? 0), discountPercent: 0, notes: "" }], submissionStatus: p.mode === "draft" ? "Draft" : "Submitted", processingStatus: "Waiting for Product", createdBy: actor, createdAt: todayText(), logs: ["RFQ dibuat"] });
      return true;
    }
    case "approveRfq":
      return approveRfq(data, p.rfqId) !== null;
    case "approveQuote":
      return approveQuote(data, p.quoteId) !== null;
    case "updateQuoteLines": {
      const quote = data.quotes.find((item) => item.id === p.quoteId);
      const lines = parseLines<SalesLine>(p.linesJson);
      if (!quote || lines.length === 0) return false;
      quote.lines = lines;
      quote.logs.push("Baris quote diperbarui");
      return true;
    }
    case "confirmOrder":
      return confirmOrder(data, p.orderId).length > 0;
    case "createInvoice":
      return createOrderInvoice(data, p.orderId, p.type || "Down Payment") !== null;
    case "verifyPayment":
      return verifyPayment(data, p.invoiceId, p.proofName ?? "", actor);
    case "voidInvoice": {
      const invoice = data.invoices.find((item) => item.id === p.invoiceId);
      if (!invoice) return false;
      invoice.status = "Void";
      invoice.logs.push("Invoice di-void");
      return true;
    }
    case "sendInvoice": {
      const invoice = data.invoices.find((item) => item.id === p.invoiceId);
      if (!invoice) return false;
      invoice.logs.push("Invoice dikirim ke customer");
      return true;
    }
    case "workOrderAction":
      return changeWorkOrderStatus(data, p.workOrderId, p.woAction, actor);
    case "createMaterialRequest": {
      const workOrder = data.workOrders.find((item) => item.id === p.workOrderId);
      if (!workOrder) return false;
      createMaterialRequest(data, workOrder);
      return true;
    }
    case "createPurchaseOrder": {
      const lines = parseLines<PurchaseLine>(p.linesJson);
      data.purchaseOrders.push({ id: makeId("po"), number: nextNumber(data, "purchaseOrder", "PO"), vendorId: p.vendorId, poDate: p.poDate || todayText(), expectedDeliveryDate: p.expectedDeliveryDate ?? "", currency: p.currency || "IDR", taxRatePercent: num(p.taxRatePercent, 11), lines: lines.length > 0 ? lines : [{ type: "Material", itemName: p.itemName, description: p.description ?? "", workOrderRef: p.workOrderRef ?? "", quantity: num(p.quantity, 1), unitPrice: num(p.unitPrice, 0) }], receipts: [], notes: p.notes ?? "", paymentStatus: "Unpaid", status: p.mode === "draft" ? "Draft" : "Waiting for Approval", createdAt: todayText(), logs: ["PO dibuat"] });
      return true;
    }
    case "addReceipt": {
      const po = data.purchaseOrders.find((item) => item.id === p.purchaseOrderId);
      if (!po) return false;
      po.receipts.push({ id: makeId("rec"), receivedDate: todayText(), itemName: p.itemName, quantity: num(p.quantity, 0), notes: p.notes ?? "" });
      po.logs.push("Penerimaan dicatat");
      return true;
    }
    case "setPurchaseStatus": {
      const po = data.purchaseOrders.find((item) => item.id === p.purchaseOrderId);
      if (!po) return false;
      po.status = p.status;
      po.logs.push("Status PO menjadi " + p.status);
      return true;
    }
    case "approvePurchaseOrder": {
      const po = data.purchaseOrders.find((item) => item.id === p.purchaseOrderId);
      if (!po || po.status !== "Waiting for Approval") return false;
      po.status = "Issued";
      po.logs.push("PO disetujui dan diterbitkan");
      triggerNotification(data, "PO Issued", "PO " + po.number + " diterbitkan");
      return true;
    }
    case "saveVendorInvoice": {
      const po = data.purchaseOrders.find((item) => item.id === p.purchaseOrderId);
      if (!po) return false;
      po.vendorInvoiceNumber = p.invoiceNumber ?? "";
      po.vendorInvoiceAmount = num(p.invoiceAmount, 0);
      po.logs.push("Invoice vendor dicatat: " + po.vendorInvoiceNumber);
      return true;
    }
    case "releaseToVendor":
      return releaseToVendor(data, p.purchaseOrderId, p.proofAttachmentId ?? "");
    case "setOrderStatus":
      return changeOrderStatus(data, p.orderId, p.status, actor);
    case "updateShipment": {
      const order = data.orders.find((item) => item.id === p.orderId);
      if (!order) return false;
      order.shipment = { courier: p.courier ?? "", trackingNumber: p.trackingNumber ?? "", shipDate: p.shipDate ?? "", deliveryDate: p.deliveryDate ?? "" };
      order.logs.push("Detail pengiriman diperbarui");
      return true;
    }
    case "createProductFromRequest": {
      const custom = data.customRequests.find((item) => item.id === p.customRequestId);
      if (!custom) return false;
      data.products.push({ id: makeId("prd"), name: custom.requestedName, sku: "PRD-" + String(data.products.length + 1).padStart(3, "0"), category: "Custom", price: 0, leadTimeDays: 14, minimumOrder: 1, source: "Custom", description: custom.specification, materialNote: "", dimensions: "", weight: "", status: "Active" });
      custom.status = "Draft";
      return true;
    }
    case "completeCustomRequest":
      return completeCustomRequest(data, p.customRequestId, p.bomId ?? "", num(p.basePrice, 0));
    case "toggleNotification": {
      const rule = data.notificationRules.find((item) => item.id === p.ruleId);
      if (!rule) return false;
      rule.enabled = !rule.enabled;
      return true;
    }
    case "createCurrency":
      data.currencies.push({ id: makeId("cur"), code: p.code, name: p.name, active: true });
      return true;
    case "createExchangeRate":
      data.exchangeRates.push({ id: makeId("fx"), fromCode: p.fromCode, toCode: p.toCode, rate: num(p.rate, 0), effectiveDate: p.effectiveDate || todayText() });
      return true;
    case "createUserGroup":
      data.userGroups.push({ id: makeId("grp"), name: p.name, description: p.description ?? "", permissions: {}, createdAt: todayText() });
      return true;
    case "createUser":
      data.users.push({ id: makeId("usr"), name: p.name, email: p.email ?? "", groupId: p.groupId ?? "", status: "Active" });
      return true;
    case "updateCompany":
      data.company = { ...data.company, companyName: p.companyName || data.company.companyName, email: p.email || data.company.email, phone: p.phone || data.company.phone, address: p.address || data.company.address, taxNumber: p.taxNumber || data.company.taxNumber, taxRatePercent: num(p.taxRatePercent, data.company.taxRatePercent), bankName: p.bankName || data.company.bankName, bankAccount: p.bankAccount || data.company.bankAccount, bankHolder: p.bankHolder || data.company.bankHolder };
      return true;
    case "deleteEntity":
      // Penghapusan ditolak bila id masih dirujuk koleksi lain, supaya tidak ada referensi menggantung.
      return deleteEntity(data, p.collection, p.id);
    case "createWarehouse":
      data.warehouses.push({ id: makeId("wh"), name: p.name, code: p.code, description: p.description ?? "" });
      return true;
    case "mutateStock":
      return mutateStock(data, p.fromWarehouseId, p.toWarehouseId, p.itemType, p.itemId, num(p.quantity, 0), p.notes ?? "");
    case "runOpname":
      runOpname(data, p.warehouseId, p.itemType, p.itemId, num(p.countedQuantity, 0), p.notes ?? "");
      return true;
    case "createSubkonPo":
      data.purchaseOrders.push({ id: makeId("po"), number: nextNumber(data, "purchaseOrder", "PO"), vendorId: p.vendorId, poDate: todayText(), expectedDeliveryDate: p.expectedDeliveryDate ?? "", currency: "IDR", taxRatePercent: 0, lines: [{ type: "WO", itemName: p.sentItemName, description: "Jasa subkon dari " + (p.workOrderRef ?? ""), workOrderRef: p.workOrderRef ?? "", quantity: num(p.sentQuantity, 0), unitPrice: num(p.serviceCostPerUnit, 0) }], receipts: [], poType: "Subkon", sentItemName: p.sentItemName, sentQuantity: num(p.sentQuantity, 0), returnedQuantity: 0, serviceCostPerUnit: num(p.serviceCostPerUnit, 0), vendorStatus: "Ready to Release", released: false, notes: "", paymentStatus: "Unpaid", status: "Waiting for Approval", createdAt: todayText(), logs: ["PO subkon dibuat dari penugasan work order"] });
      return true;
    case "createRowBodyPo": {
      const product = data.products.find((item) => item.id === p.productId);
      data.purchaseOrders.push({ id: makeId("po"), number: nextNumber(data, "purchaseOrder", "PO"), vendorId: p.vendorId, poDate: todayText(), expectedDeliveryDate: p.expectedDeliveryDate ?? "", currency: "IDR", taxRatePercent: num(p.taxRatePercent, 11), lines: [{ type: "Row Body", itemName: product?.name ?? "", description: "Beli row body jadi", workOrderRef: "", quantity: num(p.quantity, 0), unitPrice: num(p.unitPrice, 0) }], receipts: [], poType: "RowBody", notes: "", paymentStatus: "Unpaid", status: "Waiting for Approval", createdAt: todayText(), logs: ["PO row body dibuat"] });
      return true;
    }
    case "receiveSubcontract":
      return receiveSubcontract(data, p.purchaseOrderId, num(p.goodQuantity, 0), num(p.rejectQuantity, 0), p.reason ?? "", p.followUp || "Return", num(p.unitCost, 0) || undefined);
    case "assignSubcontract": {
      const wo = data.workOrders.find((item) => item.id === p.workOrderId);
      if (!wo) return false;
      wo.subcontract = { vendorId: p.vendorId, operationName: p.operationName, sentQuantity: num(p.sentQuantity, 0), returnedQuantity: 0, serviceCostPerUnit: num(p.serviceCostPerUnit, 0), status: "Ready to Release" };
      wo.logs.push("Operasi " + p.operationName + " disubkonkan");
      return true;
    }
    case "recordReject":
      recordReject(data, p.sourceType, p.sourceId, p.itemName, num(p.goodQuantity, 0), num(p.rejectQuantity, 0), p.reason ?? "", p.followUp || "Rework", num(p.unitCost, 0));
      return true;
    case "createStockWorkOrder": {
      const product = data.products.find((item) => item.id === p.productId);
      const bom = product ? findBom(data, product.id) : undefined;
      const qty = num(p.quantity, 1);
      const needs = bom ? explodeBom(data, bom, qty) : [];
      const wo: WorkOrder = {
        id: makeId("wo"), number: nextNumber(data, "workOrder", "WO"), orderId: "", productId: p.productId,
        quantity: qty, priority: "Normal" as const, plannedDate: todayText(),
        operations: [], materials: needs.map((need) => ({ materialId: need.materialId, requiredQty: Math.ceil(need.quantity), issuedQty: 0, status: "Pending" })),
        costing: { materialCost: 0, laborCost: 0, subcontractCost: 0, rejectCost: 0, overheadCost: 0, totalCost: 0, costPerUnit: 0, status: "Open" },
        productionMode: "MTS", status: "Ready to Process", createdBy: actor, createdAt: todayText(),
        logs: ["Work order MTS dibuat untuk stok"]
      };
      wo.costing = actualCosting(data, wo);
      data.workOrders.push(wo);
      createMaterialRequest(data, wo);
      return true;
    }
    case "receiveRowBody": {
      const po = data.purchaseOrders.find((item) => item.id === p.purchaseOrderId);
      const product = data.products.find((item) => item.name === po?.lines[0]?.itemName);
      const semiWarehouse = warehouseForLevel(data, product?.productLevel);
      if (!po || !semiWarehouse || !product) return false;
      changeBalance(data, semiWarehouse.id, "Product", product.id, num(p.goodQuantity, 0));
      po.receipts.push({ id: makeId("rec"), receivedDate: todayText(), itemName: product.name, quantity: num(p.goodQuantity, 0), rejectQuantity: num(p.rejectQuantity, 0), rejectReason: p.reason ?? "", notes: "Penerimaan row body" });
      if (num(p.rejectQuantity, 0) > 0) recordReject(data, "Receipt", po.id, product.name, num(p.goodQuantity, 0), num(p.rejectQuantity, 0), p.reason ?? "", p.followUp || "Return", num(p.unitCost, 0));
      po.logs.push("Row body diterima ke gudang setengah jadi");
      return true;
    }
    case "createTransfer": {
      // Item dipilih sebagai "Material:id" atau "Product:id" dari satu select.
      const itemParts = (p.itemKey ?? "").split(":");
      const itemType = itemParts[0] ?? p.itemType ?? "";
      const itemId = itemParts[1] ?? p.itemId ?? "";
      if (!p.fromWarehouseId || !p.toWarehouseId || p.fromWarehouseId === p.toWarehouseId || !itemId || num(p.quantity, 0) <= 0) return false;
      createTransfer(data, { fromWarehouseId: p.fromWarehouseId, toWarehouseId: p.toWarehouseId, itemType, itemId, quantity: num(p.quantity, 0), binCode: p.binCode ?? "", toBinCode: p.toBinCode ?? "", notes: p.notes ?? "" }, actor);
      return true;
    }
    case "shipTransfer":
      return shipTransfer(data, p.transferId, actor);
    case "receiveTransfer":
      return receiveTransfer(data, p.transferId, num(p.receivedQuantity, 0), actor);
    case "cancelTransfer":
      return cancelTransfer(data, p.transferId, actor);
    case "reserveStock": {
      const itemParts = (p.itemKey ?? "").split(":");
      const itemType = itemParts[0] ?? p.itemType ?? "";
      const itemId = itemParts[1] ?? p.itemId ?? "";
      if (!p.warehouseId || !itemId || num(p.quantity, 0) <= 0) return false;
      const reservation = reserveStock(data, { warehouseId: p.warehouseId, itemType, itemId, quantity: num(p.quantity, 0), binCode: p.binCode ?? "", workOrderId: p.workOrderId || undefined, materialRequestId: p.materialRequestId || undefined }, actor);
      return reservation !== undefined;
    }
    case "releaseReservation":
      return releaseReservation(data, p.reservationId, actor);
    case "newBomVersion":
      return newBomVersion(data, p.bomId, actor) !== undefined;
    case "setDefaultBom":
      return setDefaultBom(data, p.bomId, actor);
    case "replaceComponent": {
      if (!p.oldItemId || !p.newItemId || p.oldItemId === p.newItemId) return false;
      replaceComponent(data, p.oldItemId, p.newItemId, actor);
      return true;
    }
    case "updateBom": {
      const bom = data.billOfMaterials.find((item) => item.id === p.bomId);
      // BOM yang produknya sudah dipakai work order terkunci: buat versi baru.
      if (!bom || bomLocked(data, bom.id)) return false;
      const lines = parseLines<BomLine>(p.linesJson);
      const scrapLines = parseLines<ScrapLine>(p.secondLinesJson);
      if (lines.length === 0) return false;
      bom.isPhantom = p.isPhantom === "true";
      bom.lines = lines.map((line) => ({ ...line, componentProductId: line.componentProductId || undefined, doNotExplode: line.doNotExplode === true }));
      bom.scrapLines = scrapLines.filter((line) => line.materialId);
      recordAudit(data, actor, "BillOfMaterials", bom.id, "Update", "BOM " + bom.name + " diperbarui dari form edit");
      return true;
    }
    case "updateWorkCenterRate": {
      const center = (data.workCenters ?? []).find((item) => item.id === p.workCenterId);
      if (!center) return false;
      center.hourlyRate = num(p.hourlyRate, 0) > 0 ? num(p.hourlyRate, 0) : undefined;
      if (num(p.dailyMinutes, 0) > 0) center.dailyMinutes = num(p.dailyMinutes, 0);
      recordAudit(data, actor, "WorkCenter", center.id, "Update Rate", center.name + " tarif per jam " + (center.hourlyRate ?? 0));
      return true;
    }
    case "createBulkUpload":
      return createBulkUpload(data, p.fileName || "upload.csv", p.csvText ?? "", actor) !== "";
    case "normalizeBulkUpload":
      return normalizeBulk(data, p.uploadId, parseLines<Record<string, string>>(p.choicesJson)[0] ?? {}, actor);
    case "saveBulkDraft":
      return saveBulkDraft(data, p.uploadId, parseLines<BulkUploadRow>(p.rowsJson), actor);
    case "importBulkUpload":
      return importBulk(data, p.uploadId, actor);
    case "cancelBulkUpload":
      return cancelBulk(data, p.uploadId, actor);
    case "createOpnameUpload":
      return createOpnameUpload(data, p.fileName || "opname.csv", p.csvText ?? "", actor) !== "";
    case "confirmOpnameMapping":
      return confirmOpnameMapping(data, p.opnameId, parseLines<Record<string, string>>(p.choicesJson)[0] ?? {}, actor);
    case "saveOpnameDraft":
      return saveOpnameDraft(data, p.opnameId, parseLines<MaterialStockOpnameItem>(p.rowsJson), actor);
    case "applyMaterialOpname":
      return applyOpname(data, p.opnameId, actor);
    case "cancelMaterialOpname":
      return cancelOpname(data, p.opnameId, p.reason ?? "");
    case "markNotificationRead":
      return markRead(data, p.notificationId);
    case "scanNotifications":
      scanLowStock(data);
      scanDueInvoices(data);
      return true;
    default:
      return false;
  }
}

// Tangani POST aksi: wajib login, izin modul diperiksa, mutasi dalam transaksi.
export async function POST(request: Request) {
  const body = (await request.json()) as { action: string; payload: Record<string, string> };
  const permission = actionPermissions[body.action];
  if (!permission) {
    return NextResponse.json({ ok: false, error: "Aksi tidak dikenal" }, { status: 400 });
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  const result = await activeRepository.transact((data) => {
    const user = sessionUser(data, token);
    if (!user) return { status: 401, error: "Belum login" };
    if (!canUser(data, user, permission.moduleName, permission.actionName)) {
      return { status: 403, error: "Tidak punya izin " + permission.actionName + " pada modul " + permission.moduleName };
    }
    const ok = runAction(data, body.action, body.payload ?? {}, user.name);
    if (ok) recordAudit(data, user.name, "Action", body.action, "Run", "Aksi " + body.action + " dijalankan");
    return ok ? { status: 200, error: "" } : { status: 422, error: "Aksi gagal dijalankan" };
  });
  if (result.status !== 200) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
