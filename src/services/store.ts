// Lapisan data lokal: satu file JSON di folder data/, diisi seed bila kosong.
// Seluruh akses data melewati antarmuka repository di file ini, sehingga
// jalur migrasi ke database relasional (Prisma + PostgreSQL) tinggal
// mengganti implementasi repository tanpa mengubah layanan bisnis.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { StoreData } from "@/types/models";
import { buildSeedData } from "./seedData";

// Path file store relatif terhadap root proyek.
const storePath = join(process.cwd(), "data", "store.json");

// Format log sistem sesuai aturan: (YYYY-MM-DD HH:mm:ss) pesan.
export function logMessage(message: string): void {
  const stamp = new Date().toISOString().slice(0, 19).replace("T", " ");
  console.log("(" + stamp + ") " + message);
}

// Antarmuka penyimpanan: kontrak yang sama untuk JSON lokal dan database.
export interface StoreRepository {
  readAll(): StoreData;
  writeAll(data: StoreData): void;
  transact<T>(work: (data: StoreData) => T): T;
}

// Lengkapi koleksi baru pada data lama agar store lama tetap terbaca.
function ensureCollections(data: StoreData): StoreData {
  data.sessions = data.sessions ?? [];
  data.auditEntries = data.auditEntries ?? [];
  data.attachments = data.attachments ?? [];
  data.notifications = data.notifications ?? [];
  data.workCenters = data.workCenters ?? [];
  return data;
}

// Implementasi repository berbasis file JSON lokal.
export const jsonRepository: StoreRepository = {
  // Baca seluruh data; buat dari seed bila file belum ada.
  readAll(): StoreData {
    if (!existsSync(storePath)) {
      const seed = ensureCollections(buildSeedData());
      jsonRepository.writeAll(seed);
      return seed;
    }
    const raw = readFileSync(storePath, "utf8");
    return ensureCollections(JSON.parse(raw) as StoreData);
  },
  // Tulis seluruh data secara atomik: tulis file sementara lalu rename.
  writeAll(data: StoreData): void {
    mkdirSync(join(process.cwd(), "data"), { recursive: true });
    const tempPath = storePath + ".tmp";
    writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
    renameSync(tempPath, storePath);
  },
  // Jalankan mutasi sebagai satu transaksi: bila gagal, tidak ada yang tertulis.
  transact<T>(work: (data: StoreData) => T): T {
    const data = jsonRepository.readAll();
    const result = work(data);
    jsonRepository.writeAll(data);
    return result;
  }
};

// Baca seluruh data lewat repository aktif.
export function readStore(): StoreData {
  return jsonRepository.readAll();
}

// Tulis seluruh data lewat repository aktif.
export function writeStore(data: StoreData): void {
  jsonRepository.writeAll(data);
}

// Buat id unik sederhana dari awalan dan angka acak waktu.
export function makeId(prefix: string): string {
  return prefix + "-" + Date.now().toString(36) + Math.floor(Math.random() * 1000000).toString(36);
}

// Ambil nomor urut berikutnya untuk dokumen seperti RFQ-0003.
// Counter hanya naik di dalam transaksi pemanggil, sehingga nomor tidak
// bertabrakan selama penulisan melewati repository yang sama.
export function nextNumber(data: StoreData, key: string, prefix: string): string {
  const next = (data.counters[key] ?? 0) + 1;
  data.counters[key] = next;
  return prefix + "-" + String(next).padStart(4, "0");
}

// Tanggal hari ini format ISO pendek.
export function todayText(): string {
  return new Date().toISOString().slice(0, 10);
}

// Stempel waktu sekarang format ISO lengkap.
export function nowText(): string {
  return new Date().toISOString();
}
