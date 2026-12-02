# Labaku — Proyek Eksperimen MRP Manufaktur Kitchenware

Labaku adalah proyek eksperimen aplikasi MRP (Material Requirements Planning) untuk manufaktur kitchenware skala menengah sampai besar. Proyek ini mengeksperimenkan rantai produksi tiga lapis, perhitungan HPP per level, proses subkon, warehouse per tahap, dan alur penjualan sampai penagihan dalam satu aplikasi web.

## Cara menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000 lalu masuk dengan akun demo lokal:

- Admin: `admin@labaku.example` / `demo1234` (grup Owner, akses penuh)
- Staff: `staff@labaku.example` / `demo1234` (grup Staff Produksi, izin terbatas)

Data tersimpan di `data/store.json` (dibuat otomatis dari seed pada akses pertama, folder `data/` tidak ikut repo). Hapus file itu untuk mengembalikan data contoh. Berkas lampiran tersimpan di `data/uploads/`.

Build dan test:

```bash
npm run build
npm test
```

## Konsep inti yang dieksperimenkan

- **BOM bertingkat tiga lapis**: Row Body (proses hanya sampai sanding grit 150-an, mentok 240-an) → Finishing (hanya sampai amplas 3M) → Produk Final (hanya packing dan aksesoris). Kebutuhan material diledakkan rekursif sampai bahan mentah dengan Waste % per level; pecahan dipertahankan untuk biaya, pembulatan ke atas hanya untuk kuantitas dokumen.
- **HPP per level digulung dari bawah**: material hasil ledakan BOM + biaya proses routing + biaya subkon + overhead. Actual Costing Work Order memakai biaya batch yang benar-benar dikonsumsi (FIFO), bukan harga rata-rata.
- **MRP berjenjang**: Work Order induk otomatis membuat Work Order anak untuk komponen setengah jadi yang kebutuhan bersihnya (kebutuhan kotor − stok tersedia − stok dalam perjalanan PO/subkon) lebih dari nol.
- **Subkon lewat PO bertipe WO**: penugasan Work Order membentuk PO subkon; Release to Vendor wajib bukti dokumen; penerimaan mencatat barang bagus dan reject terpisah dengan tindak lanjut Rework/Scrap/Return; 3-Ways Match membandingkan PO, penerimaan, dan invoice vendor.
- **Warehouse per tahap rantai**: Gudang Bahan, Gudang Row Body, Gudang Finishing, Gudang Produk Final, plus lokasi stok "Di Subkon (nama vendor)". Row Body dan Finishing adalah item stok tersendiri dengan saldo per lokasi. Semua perpindahan memakai dokumen mutasi dengan dokumen sumber; stok opname per lokasi.
- **Reject**: dicatat di penerimaan PO/subkon dan penyelesaian operasi; biaya Scrap masuk HPP secara eksplisit.
- **MTO dan MTS**: produk Make to Order hanya diproduksi dari Order pelanggan; produk Make to Stock bisa dibuatkan Work Order tanpa order untuk mengisi stok.

## Alur bisnis

RFQ → Quote → Order (Invoice Down Payment dibuat otomatis) → Work Order (+ Work Order anak berjenjang) → Material Request (Fulfillable/Shortage terhadap gudang yang benar) → Purchase Order → Receipt → 3-Ways Match → Invoice pelunasan (hanya sesudah DP Paid) → Payment Verification berbasis bukti → Paid → Order Completed (Ready to Ship hanya bila detail pengiriman terisi).

## Cakupan modul

Dashboard, Resources (Materials dengan Stock Batches, Stock Transactions, Adjust Stock; Vendors; Customers dengan Person In Charge; Material Requests), Manufacturing (Bill of Materials, Routing, Work Order), Product (Product Catalog, Custom Products Request dengan wizard penyelesaian), Sales (RFQ, Quotes, Orders, Invoices), Procurement (Purchase Orders), Analytics (Financial, Inventory, Sales Funnel, Work Order Monitoring, Procurement & AP — semua dihitung dari dokumen sumber dengan filter periode), Administration (User Management dengan matriks izin yang ditegakkan, Notification Management dengan notifikasi terpicu peristiwa, FX Management, Company Settings), Warehouse per tahap, Reject, dan User Guide.

## Fondasi teknis

- Next.js App Router + TypeScript ketat + Tailwind CSS.
- Lapisan penyimpanan di belakang antarmuka repository: dev lokal memakai JSON lokal dengan penulisan atomik dan transaksi; skema Prisma + PostgreSQL disiapkan di `prisma/schema.prisma` untuk jalur migrasi skala besar tanpa mengubah layanan bisnis.
- Autentikasi sesi dengan kata sandi ter-hash (scrypt), otorisasi matriks izin ditegakkan di endpoint aksi dan halaman.
- Jejak audit (siapa, kapan, apa) pada dokumen inti; penomoran dokumen dari counter di dalam transaksi.
- Form multi-baris dinamis untuk BOM, Routing, RFQ, Quote, dan PO; tabel dengan pencarian, sortir, dan pagination; upload lampiran lokal; ekspor PDF sungguhan untuk Quote dan Invoice.
- Test otomatis untuk perhitungan, alur bisnis, multi-BOM/HPP, fondasi (auth, izin, audit), perencanaan MRP, warehouse tahap, dan laporan.

## Struktur folder

- `src/app/` — halaman App Router per modul dan endpoint API (`api/action`, `api/auth`, `api/pdf`, `api/upload`).
- `src/components/` — sidebar, top bar, tabel interaktif, form generik multi-baris, tab, tombol aksi, form upload.
- `src/services/` — logika bisnis: `store.ts` (repository + transaksi), `seedData.ts`, `calculations.ts`, `workflow.ts`, `multiBom.ts` (ledakan BOM, HPP, batch FIFO, gudang tahap, subkon, reject), `planning.ts` (MRP berjenjang, kebutuhan bersih, kapasitas), `auth.ts`, `audit.ts`, `notifications.ts`, `reports.ts`, `pdf.ts`, beserta file test.
- `src/types/models.ts` — semua tipe data.
- `prisma/schema.prisma` — skema database relasional untuk jalur migrasi.
- `docs/desain.md` — dokumen desain lengkap.

## Batasan saat ini

- Penyimpanan dev lokal masih satu file JSON; database relasional baru berupa skema dan jalur migrasi, belum menjadi penyimpanan aktif.
- Notifikasi yang terkirim keluar (Email/WhatsApp) masih berupa konfigurasi; notifikasi In-App sudah terpicu peristiwa.
- FX hanya pencatatan manual kurs; dokumen penjualan dan pembelian memakai IDR.
- Seed data adalah contoh buatan sendiri untuk eksperimen lokal.
