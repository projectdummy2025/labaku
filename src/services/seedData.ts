// Data contoh buatan sendiri untuk demo lokal. Bukan data asli aplikasi asal.
import { scryptSync } from "node:crypto";
import type { StoreData } from "@/types/models";

// Hash kata sandi demo bawaan "demo1234" dengan garam tetap untuk seed.
const demoPasswordHash = "labaku-demo-salt:" + scryptSync("demo1234", "labaku-demo-salt", 32).toString("hex");

// Bangun data awal lengkap untuk semua modul.
export function buildSeedData(): StoreData {
  return {
    materials: [
      { id: "mat-1", name: "Kayu Jati Afkir", code: "MAT-001", unit: "kg", vendorId: "ven-1", price: 15000, stockQty: 500, lowStockThreshold: 100, abcClass: "A", description: "Kayu jati afkir untuk talenan", status: "Active", categoryId: "cat-1", materialType: "raw" },
      { id: "mat-2", name: "Bahan Finishing 3M", code: "MAT-002", unit: "kg", vendorId: "ven-2", price: 85000, stockQty: 40, lowStockThreshold: 20, abcClass: "B", description: "Amplas 3M, sealer, dan oil untuk finishing", status: "Active", categoryId: "cat-2", materialType: "raw" },
      { id: "mat-3", name: "Aksesoris Talenan", code: "MAT-003", unit: "pcs", vendorId: "ven-1", price: 1200, stockQty: 2000, lowStockThreshold: 500, abcClass: "C", description: "Baut dan gantungan talenan", status: "Active", categoryId: "cat-3", materialType: "raw" },
      { id: "mat-4", name: "Kemasan Packing", code: "MAT-004", unit: "pcs", vendorId: "ven-3", price: 9000, stockQty: 15, lowStockThreshold: 30, abcClass: "C", description: "Kardus dan plastik packing", status: "Active", categoryId: "cat-4", materialType: "raw" }
    ],
    materialCategories: [
      { id: "cat-1", name: "Kayu", description: "Kayu dan papan", status: "Active" },
      { id: "cat-2", name: "Finishing & Cat", description: "Cat, sealer, dan bahan finishing", status: "Active" },
      { id: "cat-3", name: "Fastener & Hardware", description: "Baut dan aksesoris logam", status: "Active" },
      { id: "cat-4", name: "Kemasan & Packing", description: "Kardus dan plastik packing", status: "Active" },
      { id: "cat-5", name: "Abrasif & Amplas", description: "Amplas dan bahan abrasif", status: "Active" },
      { id: "cat-6", name: "Perekat & Kimia", description: "Lem dan bahan kimia", status: "Active" }
    ],
    unitOfMeasures: [
      { id: "uom-1", name: "Kilogram", alias: "kg", isSystem: true, status: "Active" },
      { id: "uom-2", name: "Liter", alias: "liter", isSystem: true, status: "Active" },
      { id: "uom-3", name: "Units", alias: "units", isSystem: true, status: "Active" },
      { id: "uom-4", name: "Pcs", alias: "pcs", isSystem: true, status: "Active" },
      { id: "uom-5", name: "Gram", alias: "g", isSystem: false, status: "Active" },
      { id: "uom-6", name: "Meter", alias: "m", isSystem: false, status: "Active" },
      { id: "uom-7", name: "Box", alias: "box", isSystem: false, status: "Active" },
      { id: "uom-8", name: "Roll", alias: "roll", isSystem: false, status: "Active" }
    ],
    stockBatches: [
      { id: "bat-1", materialId: "mat-1", batchType: "Purchase", sourcePo: "PO-0001", receivedDate: "2026-11-20", quantity: 600, remainingQty: 500, costPerUnit: 14500, status: "received", batchNo: "BAT-0001", reservedQty: 0, purchaseDate: "2026-11-18", storageLocation: "A1", vendorId: "ven-1" },
      { id: "bat-2", materialId: "mat-3", batchType: "Purchase", sourcePo: "PO-0001", receivedDate: "2026-11-20", quantity: 2500, remainingQty: 2000, costPerUnit: 1100, status: "received", batchNo: "BAT-0002", reservedQty: 0, purchaseDate: "2026-11-18", storageLocation: "B1", vendorId: "ven-1" }
    ],
    batchAttachments: [],
    stockTransactions: [
      { id: "trx-1", materialId: "mat-1", date: "2026-11-20", type: "Receipt", quantity: 600, reference: "PO-0001", balanceAfter: 600, notes: "Penerimaan awal", batchId: "bat-1", actionBy: "Admin Demo" },
      { id: "trx-2", materialId: "mat-1", date: "2026-11-25", type: "Issue", quantity: -100, reference: "WO-0001", balanceAfter: 500, notes: "Pemakaian produksi", batchId: "bat-1", workOrderRef: "WO-0001", actionBy: "Admin Demo" }
    ],
    bulkUploads: [],
    uploadMappings: [],
    bulkUploadRows: [],
    materialStockOpnames: [],
    materialStockOpnameItems: [],
    activityLogs: [],
    vendors: [
      { id: "ven-1", name: "PT Kayu Nusantara", alias: "Kayu Nusantara", picName: "Sales Kayu Nusantara", picEmail: "", picPhone: "", email: "sales@kayunusantara.example", phone: "021-5550101", country: "Indonesia", address: "Jl. Industri Raya No. 10, Bekasi", registrationType: "Company", registrationNumber: "NIB-123456", taxNumber: "01.234.567.8-901.000", status: "Active" },
      { id: "ven-2", name: "CV Finishing Abadi", alias: "Finishing Abadi", picName: "Order Finishing Abadi", picEmail: "", picPhone: "", email: "order@warnaabadi.example", phone: "021-5550102", country: "Indonesia", address: "Jl. Kenanga No. 5, Tangerang", registrationType: "Company", registrationNumber: "NIB-234567", taxNumber: "02.345.678.9-012.000", status: "Active" },
      { id: "ven-3", name: "PT Karet Sentosa", alias: "Karet Sentosa", picName: "Info Karet Sentosa", picEmail: "", picPhone: "", email: "info@karetsentosa.example", phone: "021-5550103", country: "Indonesia", address: "Jl. Melati No. 8, Bogor", registrationType: "Company", registrationNumber: "NIB-345678", taxNumber: "03.456.789.0-123.000", status: "Active" },
      { id: "ven-4", name: "PT Subkon Presisi", alias: "Subkon Presisi", picName: "Job Subkon Presisi", picEmail: "", picPhone: "", email: "job@subkonpresisi.example", phone: "021-5550104", country: "Indonesia", address: "Jl. Cendana No. 12, Cikarang", registrationType: "Company", registrationNumber: "NIB-567890", taxNumber: "05.678.901.2-345.000", status: "Active" }
    ],
    customers: [
      { id: "cus-1", name: "PT Furnitur Indah", email: "procurement@furniturindah.example", phone: "021-5550201", country: "Indonesia", address: "Jl. Sudirman No. 21, Jakarta", tag: "VIP", identifierType: "NPWP", identifierNumber: "04.567.890.1-234.000", screeningStatus: "Not Screened", persons: [{ name: "Budi Santoso", email: "budi@furniturindah.example", phone: "081200000001", position: "Procurement" }], status: "Active" },
      { id: "cus-2", name: "CV Mebel Jaya", email: "admin@mebeljaya.example", phone: "021-5550202", country: "Indonesia", address: "Jl. Ahmad Yani No. 3, Surabaya", tag: "Reguler", identifierType: "NIB", identifierNumber: "NIB-456789", screeningStatus: "Not Screened", persons: [{ name: "Sari Wulandari", email: "sari@mebeljaya.example", phone: "081200000002", position: "Owner" }], status: "Active" }
    ],
    products: [
      { id: "prd-1", name: "Talenan Standar", sku: "PRD-001", category: "Furniture", price: 750000, leadTimeDays: 7, minimumOrder: 10, source: "Manufactured", productionMode: "MTS", productLevel: "Final", description: "Talenan kayu standar siap jual", materialNote: "Kayu jati dan aksesoris", dimensions: "120x60x75 cm", weight: "12 kg", status: "Active" },
      { id: "prd-2", name: "Talenan Oval Besar", sku: "PRD-002", category: "Storage", price: 1250000, leadTimeDays: 10, minimumOrder: 5, source: "Manufactured", productionMode: "MTO", productLevel: "Final", description: "Talenan oval ukuran besar", materialNote: "Kayu jati", dimensions: "200x60x200 cm", weight: "35 kg", status: "Active" },
      { id: "prd-3", name: "Talenan Custom Ukiran", sku: "PRD-003", category: "Custom", price: 2500000, leadTimeDays: 14, minimumOrder: 1, source: "Custom", productionMode: "MTO", productLevel: "Final", description: "Talenan ukiran custom", materialNote: "Kayu jati pilihan", dimensions: "Custom", weight: "50 kg", status: "Active" },
      { id: "prd-4", name: "Talenan Mentah (Row Body)", sku: "PRD-004", category: "Semi Finished", price: 300000, leadTimeDays: 3, minimumOrder: 1, source: "Manufactured", productionMode: "MTS", productLevel: "Row Body", description: "Row body talenan, berhenti di sanding 150 sampai 240", materialNote: "Kayu jati dan aksesoris", dimensions: "120x60 cm", weight: "8 kg", status: "Active" },
      { id: "prd-5", name: "Talenan Finishing", sku: "PRD-005", category: "Semi Finished", price: 450000, leadTimeDays: 5, minimumOrder: 1, source: "Manufactured", productionMode: "MTS", productLevel: "Finishing", description: "Talenan sesudah finishing, berhenti di amplas 3M", materialNote: "Row body dan bahan finishing 3M", dimensions: "120x60 cm", weight: "8.5 kg", status: "Active" },
      { id: "prd-6", name: "Talenan Final (Packing dan Aksesoris)", sku: "PRD-006", category: "Furniture", price: 950000, leadTimeDays: 7, minimumOrder: 5, source: "Manufactured", productionMode: "MTO", productLevel: "Final", description: "Talenan final, hanya packing dan aksesoris", materialNote: "Talenan finishing dan aksesoris", dimensions: "120x60x75 cm", weight: "10 kg", status: "Active" }
    ],
    billOfMaterials: [
      { id: "bom-1", name: "BOM Talenan Standar v1", productId: "prd-1", version: "1.0", routingId: "rou-1", lines: [{ materialId: "mat-1", quantity: 8, unit: "kg", wastePercent: 5 }, { materialId: "mat-2", quantity: 0.5, unit: "kg", wastePercent: 10 }, { materialId: "mat-3", quantity: 16, unit: "pcs", wastePercent: 0 }], isDefault: true, status: "Active", createdAt: "2026-11-15" },
      { id: "bom-2", name: "BOM Talenan Oval Besar v1", productId: "prd-2", version: "1.0", routingId: "rou-1", lines: [{ materialId: "mat-1", quantity: 25, unit: "kg", wastePercent: 5 }, { materialId: "mat-3", quantity: 40, unit: "pcs", wastePercent: 0 }], isDefault: true, status: "Active", createdAt: "2026-11-16" },
      { id: "bom-3", name: "BOM Talenan Mentah (Row Body) v1", productId: "prd-4", version: "1.0", routingId: "rou-1", lines: [{ materialId: "mat-1", quantity: 6, unit: "kg", wastePercent: 5 }, { materialId: "mat-3", quantity: 8, unit: "pcs", wastePercent: 0 }], isDefault: true, status: "Active", createdAt: "2026-11-17" },
      { id: "bom-4", name: "BOM Talenan Finishing v1", productId: "prd-5", version: "1.0", routingId: "rou-3", lines: [{ materialId: "", componentProductId: "prd-4", quantity: 1, unit: "pcs", wastePercent: 2 }, { materialId: "mat-2", quantity: 0.4, unit: "kg", wastePercent: 10 }], isDefault: true, status: "Active", createdAt: "2026-11-17" },
      { id: "bom-5", name: "BOM Talenan Final (Packing dan Aksesoris) v1", productId: "prd-6", version: "1.0", routingId: "rou-1", lines: [{ materialId: "", componentProductId: "prd-5", quantity: 1, unit: "pcs", wastePercent: 0 }, { materialId: "mat-3", quantity: 4, unit: "pcs", wastePercent: 0 }], isDefault: true, status: "Active", createdAt: "2026-11-17" }
    ],
    routings: [
      { id: "rou-1", name: "Routing Talenan Standar", description: "Potong, bentuk, sanding, finishing 3M, packing", operations: [{ name: "Pemotongan Kayu", workCenter: "Sawmill", setupMinutes: 15, runMinutes: 30 }, { name: "Pembentukan", workCenter: "Shaping", setupMinutes: 10, runMinutes: 45 }, { name: "Amplas 3M", workCenter: "Finishing", setupMinutes: 20, runMinutes: 40 }, { name: "Packing dan Aksesoris", workCenter: "Packing", setupMinutes: 5, runMinutes: 25 }], status: "Active", createdAt: "2026-11-15" },
      { id: "rou-2", name: "Routing Row Body (sampai sanding 240)", description: "Berhenti di sanding 150 sampai mentok 240", operations: [{ name: "Pemotongan Kayu", workCenter: "Sawmill", setupMinutes: 15, runMinutes: 30 }, { name: "Pembentukan", workCenter: "Shaping", setupMinutes: 10, runMinutes: 25 }, { name: "Sanding 150", workCenter: "Sanding", setupMinutes: 4, runMinutes: 8 }, { name: "Sanding 240", workCenter: "Sanding", setupMinutes: 3, runMinutes: 5 }], status: "Active", createdAt: "2026-11-17" },
      { id: "rou-3", name: "Routing Finishing (sampai amplas 3M)", description: "Berhenti di amplas 3M", operations: [{ name: "Amplas 3M Kasar", workCenter: "Finishing", setupMinutes: 10, runMinutes: 30 }, { name: "Amplas 3M Halus", workCenter: "Finishing", setupMinutes: 5, runMinutes: 15 }], status: "Active", createdAt: "2026-11-17" },
      { id: "rou-4", name: "Routing Final (packing dan aksesoris)", description: "Hanya packing dan pemasangan aksesoris", operations: [{ name: "Pemasangan Aksesoris", workCenter: "Packing", setupMinutes: 5, runMinutes: 15 }, { name: "Packing", workCenter: "Packing", setupMinutes: 5, runMinutes: 5 }], status: "Active", createdAt: "2026-11-17" }
    ],
    requestsForQuote: [
      { id: "rfq-1", number: "RFQ-0001", customerId: "cus-1", rfqDate: "2026-11-28", expectedDeliveryDate: "2026-12-20", source: "Email", notes: "Kebutuhan proyek kantor baru", lines: [{ productId: "prd-1", productName: "Talenan Standar", quantity: 20, unitPrice: 750000, discountPercent: 0, notes: "" }], submissionStatus: "Approved", processingStatus: "Quote Created", createdBy: "Admin Demo", createdAt: "2026-11-28", logs: ["RFQ dibuat", "RFQ disetujui"] },
      { id: "rfq-2", number: "RFQ-0002", customerId: "cus-2", rfqDate: "2026-12-01", expectedDeliveryDate: "2026-12-25", source: "WhatsApp", notes: "", lines: [{ productId: "prd-2", productName: "Talenan Oval Besar", quantity: 5, unitPrice: 1250000, discountPercent: 0, notes: "" }], submissionStatus: "Submitted", processingStatus: "Waiting for Product", createdBy: "Admin Demo", createdAt: "2026-12-01", logs: ["RFQ dibuat"] }
    ],
    quotes: [
      { id: "quo-1", number: "QUO-0001", rfqId: "rfq-1", customerId: "cus-1", currency: "IDR", downPaymentPercent: 50, validUntil: "2026-12-15", taxRatePercent: 11, lines: [{ productId: "prd-1", productName: "Talenan Standar", quantity: 20, unitPrice: 750000, discountPercent: 5, notes: "" }], approvalStatus: "Approved", status: "Approved", createdBy: "Admin Demo", createdAt: "2026-11-29", logs: ["Quote dibuat dari RFQ-0001", "Quote disetujui"] }
    ],
    orders: [
      { id: "ord-1", number: "ORD-0001", quoteId: "quo-1", customerId: "cus-1", purchaseOrderNumber: "PO-CUST-88", priority: "High", plannedStart: "2026-12-05", plannedEnd: "2026-12-18", actualStart: "", actualEnd: "", remarks: "", lines: [{ productId: "prd-1", productName: "Talenan Standar", quantity: 20, unitPrice: 750000, discountPercent: 5, notes: "" }], shipment: { courier: "", trackingNumber: "", shipDate: "", deliveryDate: "" }, status: "Confirmed", createdBy: "Admin Demo", createdAt: "2026-11-30", logs: ["Order dibuat dari QUO-0001", "Order dikonfirmasi"] }
    ],
    workOrders: [
      { id: "wo-1", number: "WO-0001", orderId: "ord-1", productId: "prd-1", quantity: 20, priority: "High", plannedDate: "2026-12-06", operations: [{ name: "Pemotongan Kayu", workCenter: "Sawmill", status: "Not Started", startedAt: "", endedAt: "" }, { name: "Pembentukan", workCenter: "Shaping", status: "Not Started", startedAt: "", endedAt: "" }, { name: "Amplas 3M", workCenter: "Finishing", status: "Not Started", startedAt: "", endedAt: "" }, { name: "Packing dan Aksesoris", workCenter: "Packing", status: "Not Started", startedAt: "", endedAt: "" }], materials: [{ materialId: "mat-1", requiredQty: 168, issuedQty: 0, status: "Pending" }, { materialId: "mat-2", requiredQty: 11, issuedQty: 0, status: "Pending" }, { materialId: "mat-3", requiredQty: 320, issuedQty: 0, status: "Pending" }], costing: { materialCost: 2878000, laborCost: 1500000, overheadCost: 500000, totalCost: 4878000, status: "Open" }, status: "Ready to Process", createdBy: "Admin Demo", createdAt: "2026-11-30", logs: ["Work order dibuat dari ORD-0001"] }
    ],
    materialRequests: [
      { id: "mr-1", number: "MR-0001", workOrderId: "wo-1", requestedBy: "Admin Demo", requestedDate: "2026-12-01", lines: [{ materialId: "mat-1", lineType: "BOM", requestedQty: 168, fulfillableQty: 168, shortageQty: 0, status: "Not Started" }, { materialId: "mat-2", lineType: "BOM", requestedQty: 11, fulfillableQty: 11, shortageQty: 0, status: "Not Started" }, { materialId: "mat-3", lineType: "BOM", requestedQty: 320, fulfillableQty: 320, shortageQty: 0, status: "Not Started" }], status: "New Request", logs: ["2026-12-01 New Request dari WO-0001"] }
    ],
    purchaseOrders: [
      { id: "po-1", number: "PO-0001", vendorId: "ven-1", poDate: "2026-11-18", expectedDeliveryDate: "2026-11-20", currency: "IDR", taxRatePercent: 11, lines: [{ type: "Material", itemName: "Kayu Jati Afkir", description: "", workOrderRef: "", quantity: 600, unitPrice: 14500 }, { type: "Material", itemName: "Aksesoris Talenan", description: "", workOrderRef: "", quantity: 2500, unitPrice: 1100 }], receipts: [{ id: "rec-1", receivedDate: "2026-11-20", itemName: "Kayu Jati Afkir", quantity: 600, notes: "Lengkap" }], notes: "", paymentStatus: "Paid", status: "Completed", createdAt: "2026-11-18", logs: ["PO dibuat", "Barang diterima"] }
    ],
    invoices: [
      { id: "inv-1", number: "INV-0001", orderId: "ord-1", type: "Down Payment", issueDate: "2026-12-01", dueDate: "2026-12-08", taxRatePercent: 11, lines: [{ productId: "prd-1", productName: "Talenan Standar (DP 50%)", quantity: 1, unitPrice: 7908750, discountPercent: 0, notes: "" }], paymentStatus: "Waiting for Payment", status: "Issued", logs: ["Invoice DP dibuat"] }
    ],
    customRequests: [
      { id: "cpr-1", number: "CPR-0001", rfqId: "rfq-2", customerId: "cus-2", requestedName: "Talenan Custom Ukiran Besar", requestedQuantity: 3, specification: "Tinggi 3 pcs, warna biru", status: "New", createdBy: "Admin Demo", createdAt: "2026-12-01" }
    ],
    userGroups: [
      { id: "grp-1", name: "Owner", description: "Akses penuh", permissions: { Materials: ["View", "Create", "Edit", "Delete"], Sales: ["View", "Create", "Edit", "Delete"], Manufacturing: ["View", "Create", "Edit", "Delete"], Procurement: ["View", "Create", "Edit", "Delete"], Administration: ["View", "Create", "Edit", "Delete"] }, createdAt: "2026-11-01" },
      { id: "grp-2", name: "Staff Produksi", description: "Fokus manufaktur", permissions: { Materials: ["View"], Sales: ["View"], Manufacturing: ["View", "Edit"], Procurement: ["View"], Administration: [] }, createdAt: "2026-11-01" }
    ],
    users: [
      { id: "usr-1", name: "Admin Demo", email: "admin@labaku.example", groupId: "grp-1", status: "Active", passwordHash: demoPasswordHash },
      { id: "usr-2", name: "Staff Demo", email: "staff@labaku.example", groupId: "grp-2", status: "Active", passwordHash: demoPasswordHash }
    ],
    notificationRules: [
      { id: "not-1", event: "RFQ Submitted", channel: "Email", recipients: "sales@labaku.example", enabled: true },
      { id: "not-2", event: "Quote Approved", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-3", event: "Order Overdue", channel: "WhatsApp", recipients: "Admin Demo", enabled: false },
      { id: "not-4", event: "Work Order Overdue", channel: "In-App", recipients: "Staff Produksi", enabled: true },
      { id: "not-5", event: "Invoice Due", channel: "In-App", recipients: "finance@labaku.example", enabled: true },
      { id: "not-6", event: "PO Issued", channel: "Email", recipients: "procurement@labaku.example", enabled: true },
      { id: "not-7", event: "Low Stock", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-8", event: "Work Order Completed", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-9", event: "Invoice Paid", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-10", event: "Quote Created", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-11", event: "Order Confirmed", channel: "In-App", recipients: "Owner", enabled: true },
      { id: "not-12", event: "Custom Product Completed", channel: "In-App", recipients: "Owner", enabled: true }
    ],
    currencies: [
      { id: "cur-1", code: "IDR", name: "Indonesian Rupiah", active: true },
      { id: "cur-2", code: "USD", name: "US Dollar", active: true }
    ],
    exchangeRates: [
      { id: "fx-1", fromCode: "USD", toCode: "IDR", rate: 15800, effectiveDate: "2026-12-01" }
    ],
    company: { companyName: "Labaku Manufacturing", address: "Jl. Contoh No. 1, Jakarta", email: "halo@labaku.example", phone: "021-5550000", taxNumber: "00.000.000.0-000.000", taxRatePercent: 11, bankName: "Bank Contoh", bankAccount: "1234567890", bankHolder: "Labaku Manufacturing", invoiceTerms: "Pembayaran maks 7 hari", quoteTerms: "Harga berlaku 14 hari", purchaseTerms: "Barang diterima maks 3 hari kerja" },
    warehouses: [
      { id: "wh-1", name: "Gudang Bahan", code: "WH-RAW", description: "Material mentah", kind: "Stage", bins: ["A1", "A2", "B1"] },
      { id: "wh-2", name: "Gudang Row Body", code: "WH-ROW", description: "Barang setengah jadi hasil sanding sampai 240", kind: "Stage", bins: ["R1", "R2"] },
      { id: "wh-4", name: "Gudang Finishing", code: "WH-FNS", description: "Barang setengah jadi hasil sampai amplas 3M", kind: "Stage", bins: ["F1", "F2"] },
      { id: "wh-3", name: "Gudang Produk Final", code: "WH-FIN", description: "Sudah packing dan aksesoris, siap kirim", kind: "Stage", bins: ["P1", "P2"] }
    ],
    stockBalances: [
      { id: "bal-1", warehouseId: "wh-1", itemType: "Material", itemId: "mat-1", quantity: 500 },
      { id: "bal-2", warehouseId: "wh-1", itemType: "Material", itemId: "mat-2", quantity: 40 },
      { id: "bal-3", warehouseId: "wh-1", itemType: "Material", itemId: "mat-3", quantity: 2000 },
      { id: "bal-4", warehouseId: "wh-1", itemType: "Material", itemId: "mat-4", quantity: 15 },
      { id: "bal-5", warehouseId: "wh-2", itemType: "Product", itemId: "prd-4", quantity: 25 },
      { id: "bal-6", warehouseId: "wh-4", itemType: "Product", itemId: "prd-5", quantity: 10 },
      { id: "bal-7", warehouseId: "wh-3", itemType: "Product", itemId: "prd-6", quantity: 5 },
      { id: "bal-8", warehouseId: "wh-3", itemType: "Product", itemId: "prd-1", quantity: 8 }
    ],
    stockMutations: [
      { id: "mut-1", number: "MUT-0001", fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-2", quantity: 5, date: "2026-11-28", notes: "Bahan finishing untuk tahap 3M" }
    ],
    stockOpnames: [],
    rejectRecords: [
      { id: "rej-1", sourceType: "Operation", sourceId: "wo-1", itemName: "Talenan Mentah (Row Body)", goodQuantity: 18, rejectQuantity: 2, reason: "Sanding tidak rata", followUp: "Rework", costImpact: 0, date: "2026-12-01" }
    ],
    counters: { material: 4, vendor: 4, customer: 2, product: 6, bom: 5, routing: 4, rfq: 2, quote: 1, order: 1, workOrder: 1, materialRequest: 1, purchaseOrder: 1, invoice: 1, customRequest: 1, batch: 2, transaction: 2, receipt: 1, mutation: 1, opname: 0, transfer: 0 },
    sessions: [],
    auditEntries: [],
    attachments: [],
    notifications: [],
    transferOrders: [],
    stockReservations: [],
    workCenters: [
      { id: "wc-1", name: "Sawmill", dailyMinutes: 480, hourlyRate: 60000 },
      { id: "wc-2", name: "Shaping", dailyMinutes: 480, hourlyRate: 60000 },
      { id: "wc-3", name: "Sanding", dailyMinutes: 480, hourlyRate: 60000 },
      { id: "wc-4", name: "Finishing", dailyMinutes: 480, hourlyRate: 60000 },
      { id: "wc-5", name: "Packing", dailyMinutes: 480, hourlyRate: 60000 }
    ]
  };
}
