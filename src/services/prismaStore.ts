// Repository database Labaku berbasis Prisma dan SQLite.
// Kontraknya sama dengan repository JSON di store.ts: baca seluruh data,
// tulis seluruh data dalam satu transaksi, dan mutasi dalam transaksi.
// Bila DATABASE_URL kosong, store.ts tetap memakai repository JSON lokal.
import { Prisma, PrismaClient } from "@prisma/client";
import type {
  ActivityLog, AppUser, AttachmentRecord, AuditEntry, BatchAttachment,
  BillOfMaterials, BulkUpload, CompanySettings, Currency, Customer,
  CustomRequest, ExchangeRate, Invoice, Material, MaterialCategory,
  MaterialRequest, MaterialStockOpname, MaterialStockOpnameItem,
  NotificationItem, NotificationRule, Product, PurchaseOrder, RejectRecord,
  RequestForQuote, Routing, SalesOrder, SessionRecord, StockBalance,
  BulkUploadRow, StockBatch, StockMutation, StockOpname, StockReservation,
  StockTransaction, UploadMapping,
  StoreData, TransferOrder, UnitOfMeasure, UserGroup, Vendor, Warehouse,
  WorkCenter, WorkOrder
} from "@/types/models";
import { buildSeedData } from "./seedData";

// Batas waktu transaksi interaktif agar penulisan seluruh store tidak terputus.
const transactionTimeout = 30000;
const waitingLimit = 10000;

// Satu client Prisma dipakai bersama selama proses berjalan.
interface ClientHolder {
  prismaClient?: PrismaClient;
}
const clientHolder = globalThis as ClientHolder;
const prismaClient = clientHolder.prismaClient ?? new PrismaClient();
clientHolder.prismaClient = prismaClient;

// Client database: client utama atau client transaksi interaktif.
type DatabaseClient = PrismaClient | Prisma.TransactionClient;

// Format log sistem sesuai aturan: (YYYY-MM-DD HH:mm:ss) pesan.
function logMessage(message: string): void {
  const stamp = new Date().toISOString().slice(0, 19).replace("T", " ");
  console.log("(" + stamp + ") " + message);
}

// Buang nilai null dari baris database agar field opsional kembali undefined.
function dropNulls(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => dropNulls(item));
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== null) {
        cleaned[key] = dropNulls(entry);
      }
    }
    return cleaned;
  }
  return value;
}

// Buang nilai undefined dari data aplikasi agar field opsional tersimpan null.
function dropUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => dropUndefined(item));
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) {
        cleaned[key] = dropUndefined(entry);
      }
    }
    return cleaned;
  }
  return value;
}

// Siapkan baris koleksi untuk ditulis: buang field undefined per baris.
function prepareRows(rows: unknown[]): unknown[] {
  return rows.map((row) => dropUndefined(row));
}

// Baca semua tabel sekaligus, satu findMany per tabel tanpa query dalam loop.
async function readRows(client: DatabaseClient) {
  const materials = await client.material.findMany();
  const materialCategories = await client.materialCategory.findMany();
  const unitOfMeasures = await client.unitOfMeasure.findMany();
  const stockBatches = await client.stockBatch.findMany();
  const batchAttachments = await client.batchAttachment.findMany();
  const stockTransactions = await client.stockTransaction.findMany();
  const bulkUploads = await client.bulkUpload.findMany();
  const uploadMappings = await client.uploadMapping.findMany();
  const bulkUploadRows = await client.bulkUploadRow.findMany();
  const materialStockOpnames = await client.materialStockOpname.findMany();
  const materialStockOpnameItems = await client.materialStockOpnameItem.findMany();
  const activityLogs = await client.activityLog.findMany();
  const vendors = await client.vendor.findMany();
  const customers = await client.customer.findMany();
  const products = await client.product.findMany();
  const billOfMaterials = await client.billOfMaterials.findMany();
  const routings = await client.routing.findMany();
  const requestsForQuote = await client.requestForQuote.findMany();
  const quotes = await client.quote.findMany();
  const orders = await client.salesOrder.findMany();
  const workOrders = await client.workOrder.findMany();
  const materialRequests = await client.materialRequest.findMany();
  const purchaseOrders = await client.purchaseOrder.findMany();
  const invoices = await client.invoice.findMany();
  const customRequests = await client.customRequest.findMany();
  const userGroups = await client.userGroup.findMany();
  const users = await client.appUser.findMany();
  const sessions = await client.sessionRecord.findMany();
  const auditEntries = await client.auditEntry.findMany();
  const attachments = await client.attachmentRecord.findMany();
  const notifications = await client.notificationItem.findMany();
  const notificationRules = await client.notificationRule.findMany();
  const workCenters = await client.workCenter.findMany();
  const currencies = await client.currency.findMany();
  const exchangeRates = await client.exchangeRate.findMany();
  const company = await client.companySettings.findFirst();
  const warehouses = await client.warehouse.findMany();
  const stockBalances = await client.stockBalance.findMany();
  const stockMutations = await client.stockMutation.findMany();
  const transferOrders = await client.transferOrder.findMany();
  const stockReservations = await client.stockReservation.findMany();
  const stockOpnames = await client.stockOpname.findMany();
  const rejectRecords = await client.rejectRecord.findMany();
  const counters = await client.documentCounter.findMany();
  return {
    materials, materialCategories, unitOfMeasures, stockBatches,
    batchAttachments, stockTransactions, bulkUploads, uploadMappings,
    bulkUploadRows, materialStockOpnames,
    materialStockOpnameItems, activityLogs, vendors, customers, products,
    billOfMaterials, routings, requestsForQuote, quotes, orders, workOrders,
    materialRequests, purchaseOrders, invoices, customRequests, userGroups,
    users, sessions, auditEntries, attachments, notifications,
    notificationRules, workCenters, currencies, exchangeRates, company,
    warehouses, stockBalances, stockMutations, transferOrders,
    stockReservations, stockOpnames, rejectRecords, counters
  };
}

// Tipe hasil baca semua tabel.
type DatabaseRows = Awaited<ReturnType<typeof readRows>>;

// Susun StoreData dari baris database; null kembali menjadi undefined.
function buildStoreData(rows: DatabaseRows): StoreData {
  const counters: Record<string, number> = {};
  for (const row of rows.counters) {
    counters[row.key] = row.value;
  }
  const companyRow = rows.company;
  const company = dropNulls({
    companyName: companyRow?.companyName ?? "",
    address: companyRow?.address ?? "",
    email: companyRow?.email ?? "",
    phone: companyRow?.phone ?? "",
    taxNumber: companyRow?.taxNumber ?? "",
    taxRatePercent: companyRow?.taxRatePercent ?? 0,
    bankName: companyRow?.bankName ?? "",
    bankAccount: companyRow?.bankAccount ?? "",
    bankHolder: companyRow?.bankHolder ?? "",
    invoiceTerms: companyRow?.invoiceTerms ?? "",
    quoteTerms: companyRow?.quoteTerms ?? "",
    purchaseTerms: companyRow?.purchaseTerms ?? ""
  }) as CompanySettings;
  return {
    materials: dropNulls(rows.materials) as Material[],
    materialCategories: dropNulls(rows.materialCategories) as MaterialCategory[],
    unitOfMeasures: dropNulls(rows.unitOfMeasures) as UnitOfMeasure[],
    stockBatches: dropNulls(rows.stockBatches) as StockBatch[],
    batchAttachments: dropNulls(rows.batchAttachments) as BatchAttachment[],
    stockTransactions: dropNulls(rows.stockTransactions) as StockTransaction[],
    bulkUploads: dropNulls(rows.bulkUploads) as BulkUpload[],
    uploadMappings: dropNulls(rows.uploadMappings) as UploadMapping[],
    bulkUploadRows: dropNulls(rows.bulkUploadRows) as BulkUploadRow[],
    materialStockOpnames: dropNulls(rows.materialStockOpnames) as MaterialStockOpname[],
    materialStockOpnameItems: dropNulls(rows.materialStockOpnameItems) as MaterialStockOpnameItem[],
    activityLogs: dropNulls(rows.activityLogs) as ActivityLog[],
    vendors: dropNulls(rows.vendors) as Vendor[],
    customers: dropNulls(rows.customers) as Customer[],
    products: dropNulls(rows.products) as Product[],
    billOfMaterials: dropNulls(rows.billOfMaterials) as BillOfMaterials[],
    routings: dropNulls(rows.routings) as Routing[],
    requestsForQuote: dropNulls(rows.requestsForQuote) as RequestForQuote[],
    quotes: dropNulls(rows.quotes) as StoreData["quotes"],
    orders: dropNulls(rows.orders) as SalesOrder[],
    workOrders: dropNulls(rows.workOrders) as WorkOrder[],
    materialRequests: dropNulls(rows.materialRequests) as MaterialRequest[],
    purchaseOrders: dropNulls(rows.purchaseOrders) as PurchaseOrder[],
    invoices: dropNulls(rows.invoices) as Invoice[],
    customRequests: dropNulls(rows.customRequests) as CustomRequest[],
    userGroups: dropNulls(rows.userGroups) as UserGroup[],
    users: dropNulls(rows.users) as AppUser[],
    notificationRules: dropNulls(rows.notificationRules) as NotificationRule[],
    currencies: dropNulls(rows.currencies) as Currency[],
    exchangeRates: dropNulls(rows.exchangeRates) as ExchangeRate[],
    company,
    warehouses: dropNulls(rows.warehouses) as Warehouse[],
    stockBalances: dropNulls(rows.stockBalances) as StockBalance[],
    stockMutations: dropNulls(rows.stockMutations) as StockMutation[],
    stockOpnames: dropNulls(rows.stockOpnames) as StockOpname[],
    rejectRecords: dropNulls(rows.rejectRecords) as RejectRecord[],
    counters,
    sessions: dropNulls(rows.sessions) as SessionRecord[],
    auditEntries: dropNulls(rows.auditEntries) as AuditEntry[],
    attachments: dropNulls(rows.attachments) as AttachmentRecord[],
    notifications: dropNulls(rows.notifications) as NotificationItem[],
    workCenters: dropNulls(rows.workCenters) as WorkCenter[],
    transferOrders: dropNulls(rows.transferOrders) as TransferOrder[],
    stockReservations: dropNulls(rows.stockReservations) as StockReservation[]
  };
}

// Kosongkan semua tabel sebelum diisi ulang di dalam transaksi yang sama.
async function deleteRows(client: DatabaseClient): Promise<void> {
  await client.material.deleteMany();
  await client.materialCategory.deleteMany();
  await client.unitOfMeasure.deleteMany();
  await client.stockBatch.deleteMany();
  await client.batchAttachment.deleteMany();
  await client.stockTransaction.deleteMany();
  await client.bulkUpload.deleteMany();
  await client.uploadMapping.deleteMany();
  await client.bulkUploadRow.deleteMany();
  await client.materialStockOpname.deleteMany();
  await client.materialStockOpnameItem.deleteMany();
  await client.activityLog.deleteMany();
  await client.vendor.deleteMany();
  await client.customer.deleteMany();
  await client.product.deleteMany();
  await client.billOfMaterials.deleteMany();
  await client.routing.deleteMany();
  await client.requestForQuote.deleteMany();
  await client.quote.deleteMany();
  await client.salesOrder.deleteMany();
  await client.workOrder.deleteMany();
  await client.materialRequest.deleteMany();
  await client.purchaseOrder.deleteMany();
  await client.invoice.deleteMany();
  await client.customRequest.deleteMany();
  await client.userGroup.deleteMany();
  await client.appUser.deleteMany();
  await client.sessionRecord.deleteMany();
  await client.auditEntry.deleteMany();
  await client.attachmentRecord.deleteMany();
  await client.notificationItem.deleteMany();
  await client.notificationRule.deleteMany();
  await client.workCenter.deleteMany();
  await client.currency.deleteMany();
  await client.exchangeRate.deleteMany();
  await client.companySettings.deleteMany();
  await client.warehouse.deleteMany();
  await client.stockBalance.deleteMany();
  await client.stockMutation.deleteMany();
  await client.transferOrder.deleteMany();
  await client.stockReservation.deleteMany();
  await client.stockOpname.deleteMany();
  await client.rejectRecord.deleteMany();
  await client.documentCounter.deleteMany();
}

// Isi semua tabel dari StoreData, satu createMany per tabel.
async function insertRows(client: DatabaseClient, data: StoreData): Promise<void> {
  if (data.materials.length > 0) {
    await client.material.createMany({ data: prepareRows(data.materials) as Prisma.MaterialCreateManyInput[] });
  }
  if (data.materialCategories.length > 0) {
    await client.materialCategory.createMany({ data: prepareRows(data.materialCategories) as Prisma.MaterialCategoryCreateManyInput[] });
  }
  if (data.unitOfMeasures.length > 0) {
    await client.unitOfMeasure.createMany({ data: prepareRows(data.unitOfMeasures) as Prisma.UnitOfMeasureCreateManyInput[] });
  }
  if (data.stockBatches.length > 0) {
    await client.stockBatch.createMany({ data: prepareRows(data.stockBatches) as Prisma.StockBatchCreateManyInput[] });
  }
  if (data.batchAttachments.length > 0) {
    await client.batchAttachment.createMany({ data: prepareRows(data.batchAttachments) as Prisma.BatchAttachmentCreateManyInput[] });
  }
  if (data.stockTransactions.length > 0) {
    await client.stockTransaction.createMany({ data: prepareRows(data.stockTransactions) as Prisma.StockTransactionCreateManyInput[] });
  }
  if (data.bulkUploads.length > 0) {
    await client.bulkUpload.createMany({ data: prepareRows(data.bulkUploads) as Prisma.BulkUploadCreateManyInput[] });
  }
  if (data.uploadMappings.length > 0) {
    await client.uploadMapping.createMany({ data: prepareRows(data.uploadMappings) as Prisma.UploadMappingCreateManyInput[] });
  }
  if (data.bulkUploadRows.length > 0) {
    await client.bulkUploadRow.createMany({ data: prepareRows(data.bulkUploadRows) as Prisma.BulkUploadRowCreateManyInput[] });
  }
  if (data.materialStockOpnames.length > 0) {
    await client.materialStockOpname.createMany({ data: prepareRows(data.materialStockOpnames) as Prisma.MaterialStockOpnameCreateManyInput[] });
  }
  if (data.materialStockOpnameItems.length > 0) {
    await client.materialStockOpnameItem.createMany({ data: prepareRows(data.materialStockOpnameItems) as Prisma.MaterialStockOpnameItemCreateManyInput[] });
  }
  if (data.activityLogs.length > 0) {
    await client.activityLog.createMany({ data: prepareRows(data.activityLogs) as Prisma.ActivityLogCreateManyInput[] });
  }
  if (data.vendors.length > 0) {
    await client.vendor.createMany({ data: prepareRows(data.vendors) as Prisma.VendorCreateManyInput[] });
  }
  if (data.customers.length > 0) {
    await client.customer.createMany({ data: prepareRows(data.customers) as Prisma.CustomerCreateManyInput[] });
  }
  if (data.products.length > 0) {
    await client.product.createMany({ data: prepareRows(data.products) as Prisma.ProductCreateManyInput[] });
  }
  if (data.billOfMaterials.length > 0) {
    await client.billOfMaterials.createMany({ data: prepareRows(data.billOfMaterials) as Prisma.BillOfMaterialsCreateManyInput[] });
  }
  if (data.routings.length > 0) {
    await client.routing.createMany({ data: prepareRows(data.routings) as Prisma.RoutingCreateManyInput[] });
  }
  if (data.requestsForQuote.length > 0) {
    await client.requestForQuote.createMany({ data: prepareRows(data.requestsForQuote) as Prisma.RequestForQuoteCreateManyInput[] });
  }
  if (data.quotes.length > 0) {
    await client.quote.createMany({ data: prepareRows(data.quotes) as Prisma.QuoteCreateManyInput[] });
  }
  if (data.orders.length > 0) {
    await client.salesOrder.createMany({ data: prepareRows(data.orders) as Prisma.SalesOrderCreateManyInput[] });
  }
  if (data.workOrders.length > 0) {
    await client.workOrder.createMany({ data: prepareRows(data.workOrders) as Prisma.WorkOrderCreateManyInput[] });
  }
  if (data.materialRequests.length > 0) {
    await client.materialRequest.createMany({ data: prepareRows(data.materialRequests) as Prisma.MaterialRequestCreateManyInput[] });
  }
  if (data.purchaseOrders.length > 0) {
    await client.purchaseOrder.createMany({ data: prepareRows(data.purchaseOrders) as Prisma.PurchaseOrderCreateManyInput[] });
  }
  if (data.invoices.length > 0) {
    await client.invoice.createMany({ data: prepareRows(data.invoices) as Prisma.InvoiceCreateManyInput[] });
  }
  if (data.customRequests.length > 0) {
    await client.customRequest.createMany({ data: prepareRows(data.customRequests) as Prisma.CustomRequestCreateManyInput[] });
  }
  if (data.userGroups.length > 0) {
    await client.userGroup.createMany({ data: prepareRows(data.userGroups) as Prisma.UserGroupCreateManyInput[] });
  }
  if (data.users.length > 0) {
    await client.appUser.createMany({ data: prepareRows(data.users) as Prisma.AppUserCreateManyInput[] });
  }
  const sessions = data.sessions ?? [];
  if (sessions.length > 0) {
    await client.sessionRecord.createMany({ data: prepareRows(sessions) as Prisma.SessionRecordCreateManyInput[] });
  }
  const auditEntries = data.auditEntries ?? [];
  if (auditEntries.length > 0) {
    await client.auditEntry.createMany({ data: prepareRows(auditEntries) as Prisma.AuditEntryCreateManyInput[] });
  }
  const attachments = data.attachments ?? [];
  if (attachments.length > 0) {
    await client.attachmentRecord.createMany({ data: prepareRows(attachments) as Prisma.AttachmentRecordCreateManyInput[] });
  }
  const notifications = data.notifications ?? [];
  if (notifications.length > 0) {
    await client.notificationItem.createMany({ data: prepareRows(notifications) as Prisma.NotificationItemCreateManyInput[] });
  }
  if (data.notificationRules.length > 0) {
    await client.notificationRule.createMany({ data: prepareRows(data.notificationRules) as Prisma.NotificationRuleCreateManyInput[] });
  }
  const workCenters = data.workCenters ?? [];
  if (workCenters.length > 0) {
    await client.workCenter.createMany({ data: prepareRows(workCenters) as Prisma.WorkCenterCreateManyInput[] });
  }
  if (data.currencies.length > 0) {
    await client.currency.createMany({ data: prepareRows(data.currencies) as Prisma.CurrencyCreateManyInput[] });
  }
  if (data.exchangeRates.length > 0) {
    await client.exchangeRate.createMany({ data: prepareRows(data.exchangeRates) as Prisma.ExchangeRateCreateManyInput[] });
  }
  await client.companySettings.create({ data: { id: "company", ...data.company } });
  if (data.warehouses.length > 0) {
    await client.warehouse.createMany({ data: prepareRows(data.warehouses) as Prisma.WarehouseCreateManyInput[] });
  }
  if (data.stockBalances.length > 0) {
    await client.stockBalance.createMany({ data: prepareRows(data.stockBalances) as Prisma.StockBalanceCreateManyInput[] });
  }
  if (data.stockMutations.length > 0) {
    await client.stockMutation.createMany({ data: prepareRows(data.stockMutations) as Prisma.StockMutationCreateManyInput[] });
  }
  const transferOrders = data.transferOrders ?? [];
  if (transferOrders.length > 0) {
    await client.transferOrder.createMany({ data: prepareRows(transferOrders) as Prisma.TransferOrderCreateManyInput[] });
  }
  const stockReservations = data.stockReservations ?? [];
  if (stockReservations.length > 0) {
    await client.stockReservation.createMany({ data: prepareRows(stockReservations) as Prisma.StockReservationCreateManyInput[] });
  }
  if (data.stockOpnames.length > 0) {
    await client.stockOpname.createMany({ data: prepareRows(data.stockOpnames) as Prisma.StockOpnameCreateManyInput[] });
  }
  if (data.rejectRecords.length > 0) {
    await client.rejectRecord.createMany({ data: prepareRows(data.rejectRecords) as Prisma.RejectRecordCreateManyInput[] });
  }
  const counterRows = Object.entries(data.counters).map(([key, value]) => ({ key, value }));
  if (counterRows.length > 0) {
    await client.documentCounter.createMany({ data: counterRows });
  }
}

// Tulis seluruh StoreData: kosongkan lalu isi ulang, di dalam transaksi pemanggil.
async function writeRows(client: DatabaseClient, data: StoreData): Promise<void> {
  await deleteRows(client);
  await insertRows(client, data);
}

// Baca StoreData dari database; isi seed bila database masih kosong.
async function loadData(client: DatabaseClient): Promise<StoreData> {
  const rows = await readRows(client);
  if (rows.company) {
    return buildStoreData(rows);
  }
  const seed = buildSeedData();
  await writeRows(client, seed);
  logMessage("Database kosong, seed awal ditulis ke SQLite");
  return seed;
}

// Implementasi repository berbasis Prisma dan SQLite.
export const prismaRepository = {
  // Baca seluruh data dari semua tabel.
  async readAll(): Promise<StoreData> {
    return loadData(prismaClient);
  },
  // Tulis seluruh data dalam satu transaksi Prisma.
  async writeAll(data: StoreData): Promise<void> {
    await prismaClient.$transaction(
      async (transactionClient) => {
        await writeRows(transactionClient, data);
      },
      { timeout: transactionTimeout, maxWait: waitingLimit }
    );
  },
  // Jalankan mutasi sebagai satu transaksi: baca, ubah, lalu tulis kembali.
  async transact<T>(work: (data: StoreData) => T): Promise<T> {
    return prismaClient.$transaction(
      async (transactionClient) => {
        const data = await loadData(transactionClient);
        const result = work(data);
        await writeRows(transactionClient, data);
        return result;
      },
      { timeout: transactionTimeout, maxWait: waitingLimit }
    );
  }
};

// Tutup koneksi database; dipakai skrip seed agar proses bisa berhenti.
export async function disconnectDatabase(): Promise<void> {
  await prismaClient.$disconnect();
}
