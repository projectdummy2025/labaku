// Tipe data utama clone Labaku. Semua entitas disimpan di satu store JSON.

// Status bersama untuk master data.
export type MasterStatus = "Active" | "Inactive";

// Prioritas bersama untuk order dan work order.
export type Priority = "Low" | "Normal" | "High";

// Material bahan baku.
export interface Material {
  id: string;
  name: string;
  code: string;
  unit: string;
  vendorId: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
  abcClass: string;
  description: string;
  status: MasterStatus;
  // Kategori dan jenis material dari ERD ruang lingkup Material.
  categoryId: string;
  materialType: string;
  imagePath?: string;
}

// Kategori material dari ERD ruang lingkup Material.
export interface MaterialCategory {
  id: string;
  name: string;
  description: string;
  status: MasterStatus;
}

// Satuan ukur material dari ERD ruang lingkup Material.
export interface UnitOfMeasure {
  id: string;
  name: string;
  alias?: string;
  // Unit sistem (KG, Liter, Units, Pcs) terkunci dari edit.
  isSystem: boolean;
  status: MasterStatus;
}

// Batch stok material.
export interface StockBatch {
  id: string;
  materialId: string;
  batchType: string;
  sourcePo: string;
  receivedDate: string;
  quantity: number;
  remainingQty: number;
  costPerUnit: number;
  status: string;
  // Field batch dari ERD ruang lingkup Material.
  batchNo: string;
  reservedQty: number;
  purchaseDate: string;
  expiryDate?: string;
  expectedDate?: string;
  storageLocation?: string;
  vendorId?: string;
}

// Lampiran batch dari ERD ruang lingkup Material.
export interface BatchAttachment {
  id: string;
  batchId: string;
  fileName: string;
  storedName: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

// Transaksi stok material.
export interface StockTransaction {
  id: string;
  materialId: string;
  date: string;
  type: string;
  quantity: number;
  reference: string;
  balanceAfter: number;
  notes: string;
  // Field transaksi dari ERD ruang lingkup Material.
  batchId?: string;
  workOrderRef?: string;
  productRef?: string;
  actionBy?: string;
}

// Riwayat bulk upload material dari ERD ruang lingkup Material.
export interface BulkUpload {
  id: string;
  uploadId: string;
  fileName: string;
  filePath?: string;
  createdBy: string;
  totalData: number;
  dataInFile: number;
  dataAfterReview: number;
  importedData: number;
  invalidData: number;
  status: string;
  createdAt: string;
}

// Dokumen stock opname tingkat material dari ERD ruang lingkup Material.
export interface MaterialStockOpname {
  id: string;
  number: string;
  sourceFile?: string;
  opnameBy: string;
  totalData: number;
  status: string;
  cancelReason?: string;
  appliedAt?: string;
  createdAt: string;
}

// Baris hitung stock opname tingkat material.
export interface MaterialStockOpnameItem {
  id: string;
  opnameId: string;
  materialId: string;
  batchId?: string;
  initialQty: number;
  beforeQty: number;
  countedQty: number;
  variance: number;
  result: string;
  reason?: string;
  // Field upload dan panel Create New Batch (terverifikasi 2026-12-12).
  materialSku: string;
  batchNumber: string;
  createNewBatch: boolean;
  purchaseDate?: string;
  receivedDate?: string;
  expiryDate?: string;
  costPerUnit: number;
  storageLocation?: string;
  vendorId?: string;
  attachmentName?: string;
  sourceData: string;
}

// Pemetaan satu kolom file upload ke field sistem (Mapping terverifikasi 2026-12-12).
export interface UploadMapping {
  id: string;
  refType: string;
  refId: string;
  sourceColumn: string;
  systemField: string;
  matchStatus: string;
  recommendation: string;
  required: boolean;
}

// Satu baris Review Data bulk upload yang bisa diedit dan disimpan sebagai draft.
export interface BulkUploadRow {
  id: string;
  uploadId: string;
  rowNumber: number;
  sku: string;
  materialName: string;
  categoryName: string;
  abcClass: string;
  materialType: string;
  unitName: string;
  status: string;
  stockRisk: number;
  description: string;
  rowStatus: string;
  errorMessage?: string;
  importedMaterialId?: string;
  sourceData: string;
}

// Jejak aktivitas dokumen bulk upload dan stock opname.
export interface ActivityLog {
  id: string;
  refType: string;
  refId: string;
  actorName: string;
  actorEmail: string;
  activity: string;
  createdAt: string;
}

// Vendor pemasok.
export interface Vendor {
  id: string;
  name: string;
  alias: string;
  picName: string;
  picEmail: string;
  picPhone: string;
  email: string;
  phone: string;
  country: string;
  address: string;
  registrationType: string;
  registrationNumber: string;
  taxNumber: string;
  status: MasterStatus;
}

// Penanggung jawab customer.
export interface PersonInCharge {
  name: string;
  email: string;
  phone: string;
  position: string;
}

// Customer pelanggan.
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  address: string;
  tag: string;
  identifierType: string;
  identifierNumber: string;
  screeningStatus: string;
  persons: PersonInCharge[];
  status: MasterStatus;
}

// Produk katalog.
export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  leadTimeDays: number;
  minimumOrder: number;
  source: string;
  productionMode?: string;
  productLevel?: string;
  description: string;
  materialNote: string;
  dimensions: string;
  weight: string;
  status: MasterStatus;
}

// Baris material di dalam BOM. Komponen bisa material mentah atau produk setengah jadi.
export interface BomLine {
  materialId: string;
  componentProductId?: string;
  quantity: number;
  unit: string;
  wastePercent: number;
  // Bila aktif, ledakan berhenti di komponen ini dan komponen diperlakukan
  // sebagai item stok utuh (tidak dipecah ke BOM anaknya).
  doNotExplode?: boolean;
}

// Baris hasil sampingan (scrap/by-product) di dalam BOM.
// Nilai pemulihan mengurangi HPP per unit produk induk.
export interface ScrapLine {
  materialId: string;
  quantity: number;
  recoveryRatePercent: number;
}

// Bill of materials produk.
export interface BillOfMaterials {
  id: string;
  name: string;
  productId: string;
  version: string;
  routingId: string;
  lines: BomLine[];
  scrapLines?: ScrapLine[];
  // BOM default yang dipilih otomatis untuk produk ini.
  isDefault?: boolean;
  // BOM phantom: pengelompokan logis, tidak distok, selalu dipecah ke induk.
  isPhantom?: boolean;
  status: MasterStatus;
  createdAt: string;
}

// Operasi di dalam routing.
export interface RoutingOperation {
  name: string;
  workCenter: string;
  setupMinutes: number;
  runMinutes: number;
}

// Routing proses produksi.
export interface Routing {
  id: string;
  name: string;
  description: string;
  operations: RoutingOperation[];
  status: MasterStatus;
  createdAt: string;
}

// Baris produk pada RFQ, quote, dan order.
export interface SalesLine {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  notes: string;
}

// Request for quote dari customer.
export interface RequestForQuote {
  id: string;
  number: string;
  customerId: string;
  rfqDate: string;
  expectedDeliveryDate: string;
  source: string;
  notes: string;
  lines: SalesLine[];
  submissionStatus: string;
  processingStatus: string;
  createdBy: string;
  createdAt: string;
  logs: string[];
}

// Quote penawaran harga.
export interface Quote {
  id: string;
  number: string;
  rfqId: string;
  customerId: string;
  currency: string;
  downPaymentPercent: number;
  validUntil: string;
  taxRatePercent: number;
  lines: SalesLine[];
  approvalStatus: string;
  status: string;
  createdBy: string;
  createdAt: string;
  logs: string[];
}

// Detail pengiriman order.
export interface ShipmentDetail {
  courier: string;
  trackingNumber: string;
  shipDate: string;
  deliveryDate: string;
}

// Order penjualan.
export interface SalesOrder {
  id: string;
  number: string;
  quoteId: string;
  customerId: string;
  purchaseOrderNumber: string;
  priority: Priority;
  plannedStart: string;
  plannedEnd: string;
  actualStart: string;
  actualEnd: string;
  remarks: string;
  lines: SalesLine[];
  shipment: ShipmentDetail;
  status: string;
  createdBy: string;
  createdAt: string;
  logs: string[];
}

// Operasi yang berjalan di work order.
export interface WorkOperation {
  name: string;
  workCenter: string;
  status: string;
  startedAt: string;
  endedAt: string;
}

// Material yang dibutuhkan work order.
export interface WorkMaterial {
  materialId: string;
  requiredQty: number;
  issuedQty: number;
  status: string;
  consumedCost?: number;
}

// Rincian biaya work order.
export interface WorkCosting {
  materialCost: number;
  laborCost: number;
  subcontractCost?: number;
  rejectCost?: number;
  overheadCost: number;
  totalCost: number;
  costPerUnit?: number;
  status: string;
}

// Penugasan subkon pada work order.
export interface SubcontractInfo {
  vendorId: string;
  operationName: string;
  sentQuantity: number;
  returnedQuantity: number;
  serviceCostPerUnit: number;
  status: string;
}

// Work order produksi.
export interface WorkOrder {
  id: string;
  number: string;
  orderId: string;
  parentWorkOrderId?: string;
  subcontract?: SubcontractInfo;
  productionMode?: string;
  productId: string;
  quantity: number;
  priority: Priority;
  plannedDate: string;
  operations: WorkOperation[];
  materials: WorkMaterial[];
  costing: WorkCosting;
  status: string;
  createdBy: string;
  createdAt: string;
  logs: string[];
}

// Baris permintaan material.
export interface RequestLine {
  materialId: string;
  // Asal baris kebutuhan: dari BOM work order atau kebutuhan non-BOM.
  lineType?: string;
  requestedQty: number;
  fulfillableQty: number;
  shortageQty: number;
  status: string;
  batchId?: string;
}

// Permintaan material dari work order.
export interface MaterialRequest {
  id: string;
  number: string;
  workOrderId: string;
  requestedBy: string;
  requestedDate: string;
  lines: RequestLine[];
  status: string;
  logs: string[];
}

// Baris purchase order.
export interface PurchaseLine {
  type: string;
  itemName: string;
  description: string;
  workOrderRef: string;
  quantity: number;
  unitPrice: number;
}

// Penerimaan barang purchase order, termasuk jumlah reject.
export interface PurchaseReceipt {
  id: string;
  receivedDate: string;
  itemName: string;
  quantity: number;
  rejectQuantity?: number;
  rejectReason?: string;
  notes: string;
}

// Purchase order ke vendor.
export interface PurchaseOrder {
  id: string;
  number: string;
  vendorId: string;
  poDate: string;
  expectedDeliveryDate: string;
  currency: string;
  taxRatePercent: number;
  lines: PurchaseLine[];
  receipts: PurchaseReceipt[];
  poType?: string;
  sentItemName?: string;
  sentQuantity?: number;
  returnedQuantity?: number;
  serviceCostPerUnit?: number;
  vendorStatus?: string;
  released?: boolean;
  proofAttachmentId?: string;
  vendorInvoiceNumber?: string;
  vendorInvoiceAmount?: number;
  notes: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  logs: string[];
}

// Invoice tagihan ke customer.
export interface Invoice {
  id: string;
  number: string;
  orderId: string;
  type: string;
  issueDate: string;
  dueDate: string;
  taxRatePercent: number;
  lines: SalesLine[];
  paymentStatus: string;
  status: string;
  logs: string[];
}

// Permintaan produk custom.
export interface CustomRequest {
  id: string;
  number: string;
  rfqId: string;
  customerId: string;
  requestedName: string;
  requestedQuantity: number;
  specification: string;
  status: string;
  createdBy: string;
  createdAt: string;
}

// Grup pengguna dengan izin modul.
export interface UserGroup {
  id: string;
  name: string;
  description: string;
  permissions: Record<string, string[]>;
  createdAt: string;
}

// Pengguna aplikasi.
export interface AppUser {
  id: string;
  name: string;
  email: string;
  groupId: string;
  status: MasterStatus;
  passwordHash?: string;
}

// Sesi login pengguna.
export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
}

// Jejak audit perubahan dokumen inti.
export interface AuditEntry {
  id: string;
  actor: string;
  entity: string;
  entityId: string;
  action: string;
  detail: string;
  createdAt: string;
}

// Berkas lampiran yang diunggah pengguna.
export interface AttachmentRecord {
  id: string;
  entity: string;
  entityId: string;
  fileName: string;
  storedName: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

// Notifikasi dalam aplikasi yang terpicu peristiwa.
export interface NotificationItem {
  id: string;
  event: string;
  message: string;
  recipients: string;
  read: boolean;
  createdAt: string;
}

// Pusat kerja dengan kapasitas menit per hari dan tarif per jam.
export interface WorkCenter {
  id: string;
  name: string;
  dailyMinutes: number;
  // Tarif per jam work center untuk biaya proses; kosong berarti pakai tarif cadangan.
  hourlyRate?: number;
}

// Aturan notifikasi per event.
export interface NotificationRule {
  id: string;
  event: string;
  channel: string;
  recipients: string;
  enabled: boolean;
}

// Mata uang dan kurs.
export interface Currency {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

// Kurs tukar mata uang.
export interface ExchangeRate {
  id: string;
  fromCode: string;
  toCode: string;
  rate: number;
  effectiveDate: string;
}

// Pengaturan perusahaan.
export interface CompanySettings {
  companyName: string;
  address: string;
  email: string;
  phone: string;
  taxNumber: string;
  taxRatePercent: number;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  invoiceTerms: string;
  quoteTerms: string;
  purchaseTerms: string;
}

// Seluruh isi store aplikasi.
export interface StoreData {
  materials: Material[];
  materialCategories: MaterialCategory[];
  unitOfMeasures: UnitOfMeasure[];
  stockBatches: StockBatch[];
  batchAttachments: BatchAttachment[];
  stockTransactions: StockTransaction[];
  bulkUploads: BulkUpload[];
  uploadMappings: UploadMapping[];
  bulkUploadRows: BulkUploadRow[];
  materialStockOpnames: MaterialStockOpname[];
  materialStockOpnameItems: MaterialStockOpnameItem[];
  activityLogs: ActivityLog[];
  vendors: Vendor[];
  customers: Customer[];
  products: Product[];
  billOfMaterials: BillOfMaterials[];
  routings: Routing[];
  requestsForQuote: RequestForQuote[];
  quotes: Quote[];
  orders: SalesOrder[];
  workOrders: WorkOrder[];
  materialRequests: MaterialRequest[];
  purchaseOrders: PurchaseOrder[];
  invoices: Invoice[];
  customRequests: CustomRequest[];
  userGroups: UserGroup[];
  users: AppUser[];
  notificationRules: NotificationRule[];
  currencies: Currency[];
  exchangeRates: ExchangeRate[];
  company: CompanySettings;
  warehouses: Warehouse[];
  stockBalances: StockBalance[];
  stockMutations: StockMutation[];
  stockOpnames: StockOpname[];
  rejectRecords: RejectRecord[];
  counters: Record<string, number>;
  sessions?: SessionRecord[];
  auditEntries?: AuditEntry[];
  attachments?: AttachmentRecord[];
  notifications?: NotificationItem[];
  workCenters?: WorkCenter[];
  transferOrders?: TransferOrder[];
  stockReservations?: StockReservation[];
}

// Gudang penyimpanan stok.
export interface Warehouse {
  id: string;
  name: string;
  code: string;
  description: string;
  kind?: string;
  vendorId?: string;
  // Kode bin/rak di dalam gudang ini.
  bins?: string[];
}

// Saldo stok satu item di satu gudang, bisa per bin.
export interface StockBalance {
  id: string;
  warehouseId: string;
  itemType: string;
  itemId: string;
  quantity: number;
  // Kode bin; kosong berarti saldo tingkat gudang tanpa bin.
  binCode?: string;
}

// Dokumen mutasi stok antar gudang.
export interface StockMutation {
  id: string;
  number: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  itemType: string;
  itemId: string;
  quantity: number;
  date: string;
  notes: string;
  sourceDocument?: string;
  batchId?: string;
  binCode?: string;
  // Jenis mutasi: Transfer, Adjustment, Issue, Receipt, atau kosong untuk mutasi lama.
  kind?: string;
  transferId?: string;
}

// Dokumen perpindahan stok antar gudang dengan status perjalanan.
export interface TransferOrder {
  id: string;
  number: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  itemType: string;
  itemId: string;
  binCode?: string;
  // Bin gudang tujuan; kosong berarti memakai binCode yang sama.
  toBinCode?: string;
  shippedQuantity: number;
  receivedQuantity: number;
  differenceQuantity: number;
  status: string;
  sourceDocument?: string;
  workOrderId?: string;
  purchaseOrderId?: string;
  notes: string;
  createdAt: string;
  logs: string[];
}

// Reservasi stok untuk kebutuhan work order atau material request.
export interface StockReservation {
  id: string;
  warehouseId: string;
  itemType: string;
  itemId: string;
  binCode?: string;
  quantity: number;
  workOrderId?: string;
  materialRequestId?: string;
  status: string;
  createdAt: string;
}

// Baris stok opname.
export interface OpnameLine {
  itemType: string;
  itemId: string;
  binCode?: string;
  systemQuantity: number;
  countedQuantity: number;
  difference: number;
}

// Dokumen stok opname satu gudang.
export interface StockOpname {
  id: string;
  number: string;
  warehouseId: string;
  date: string;
  lines: OpnameLine[];
  notes: string;
}

// Catatan barang reject dan tindak lanjutnya.
export interface RejectRecord {
  id: string;
  sourceType: string;
  sourceId: string;
  itemName: string;
  goodQuantity: number;
  rejectQuantity: number;
  reason: string;
  followUp: string;
  costImpact: number;
  date: string;
}
