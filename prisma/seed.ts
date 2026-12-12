// Skrip seed database Labaku: tulis buildSeedData() ke SQLite lewat
// repository Prisma, lalu verifikasi jumlah baris dan isi baca kembali.
// Jalankan dengan: npm run seed (membutuhkan DATABASE_URL di .env).
import assert from "node:assert/strict";
import { disconnectDatabase, prismaRepository } from "../src/services/prismaStore";
import { buildSeedData } from "../src/services/seedData";
import type { StoreData } from "../src/types/models";

// Daftar koleksi StoreData yang berbentuk array untuk dibandingkan.
const collectionNames = [
  "materials", "materialCategories", "unitOfMeasures", "stockBatches",
  "batchAttachments", "stockTransactions", "bulkUploads", "uploadMappings",
  "bulkUploadRows",
  "materialStockOpnames", "materialStockOpnameItems", "activityLogs",
  "vendors", "customers",
  "products", "billOfMaterials", "routings", "requestsForQuote", "quotes",
  "orders", "workOrders", "materialRequests", "purchaseOrders", "invoices",
  "customRequests", "userGroups", "users", "notificationRules", "currencies",
  "exchangeRates", "warehouses", "stockBalances", "stockMutations",
  "stockOpnames", "rejectRecords", "sessions", "auditEntries", "attachments",
  "notifications", "workCenters", "transferOrders", "stockReservations"
] as const;

// Ambil koleksi array dari StoreData berdasarkan namanya.
function collectionRows(data: StoreData, name: (typeof collectionNames)[number]): unknown[] {
  return (data[name] ?? []) as unknown[];
}

// Tulis seed, baca kembali, dan bandingkan dengan seed JSON.
async function runSeed(): Promise<void> {
  const seed = buildSeedData();
  await prismaRepository.writeAll(seed);
  const loaded = await prismaRepository.readAll();
  for (const name of collectionNames) {
    const seedRows = collectionRows(seed, name);
    const loadedRows = collectionRows(loaded, name);
    assert.equal(loadedRows.length, seedRows.length, "Jumlah baris " + name + " berbeda");
    assert.deepEqual(loadedRows, seedRows, "Isi koleksi " + name + " berbeda");
    console.log(name + ": " + loadedRows.length + " baris");
  }
  assert.deepEqual(loaded.company, seed.company, "Pengaturan perusahaan berbeda");
  console.log("company: 1 baris");
  assert.deepEqual(loaded.counters, seed.counters, "Counter dokumen berbeda");
  console.log("counters: " + Object.keys(loaded.counters).length + " baris");
  console.log("Seed selesai: isi database sama dengan seed JSON.");
}

runSeed()
  .then(async () => {
    await disconnectDatabase();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await disconnectDatabase();
    process.exit(1);
  });
