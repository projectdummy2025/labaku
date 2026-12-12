# Desain Labaku — Multi-BOM, HPP, Subkon, Gudang, Reject, MTO/MTS

## Fondasi data dan jalur migrasi database

Seluruh akses data melewati antarmuka `StoreRepository` di `src/services/store.ts` dengan kontrak async (`readAll`, `writeAll`, `transact`). Repository aktif dipilih lewat env `DATABASE_URL`: bila terisi, repository Prisma dan SQLite di `src/services/prismaStore.ts` dipakai; bila kosong, repository JSON lokal di `data/store.json` dipakai dengan penulisan atomik (tulis file sementara lalu rename). Repository Prisma membaca semua tabel dengan satu `findMany` per tabel lalu menyusun `StoreData`, menulis seluruh data dalam satu transaksi Prisma (kosongkan lalu isi ulang per tabel), dan menjalankan mutasi di dalam `$transaction` interaktif: baca, ubah lewat logika bisnis yang sama, lalu tulis kembali. Database kosong otomatis diisi seed dari `buildSeedData()`, sama seperti perilaku JSON. Penomoran dokumen memakai counter di dalam data yang sama sehingga nomor tidak bertabrakan selama penulisan melewati repository. Jejak audit (`src/services/audit.ts`) mencatat siapa, kapan, dan apa yang berubah pada dokumen inti (RFQ, Quote, Order, Work Order, Invoice, dan setiap aksi API), dengan log sistem berformat `(YYYY-MM-DD HH:mm:ss) pesan`.

Skema database ada di `prisma/schema.prisma`: 35 model yang memetakan seluruh koleksi `StoreData` (baris dokumen kompleks disimpan sebagai Json, saldo stok dengan unique per gudang+item+bin, counter dokumen sebagai tabel tersendiri, pengaturan perusahaan sebagai baris tunggal). Konvensi penamaan: nama tabel dan kolom semuanya lowercase snake_case lewat `@@map` dan `@map`; nama model dan field di TypeScript tidak berubah. Untuk sekarang database-nya SQLite (`DATABASE_URL="file:./dev.db"` di `.env`, contoh di `.env.example`); pindah ke PostgreSQL nanti cukup mengganti provider dan `DATABASE_URL` tanpa mengubah layanan bisnis.

Cara menjalankan database lokal: salin `.env.example` menjadi `.env`, jalankan `npx prisma migrate dev` untuk migrasi, lalu `npm run seed` untuk menulis seed dan memverifikasi jumlah baris serta isi baca kembali sama dengan seed JSON. Sesudah itu `npm run dev` atau `npm run start` otomatis memakai SQLite selama `DATABASE_URL` terisi. File `.env` dan `*.db` tidak masuk git.

## Autentikasi dan otorisasi

Login memakai email dan kata sandi; kata sandi di-hash dengan scrypt (`src/services/auth.ts`), sesi disimpan sebagai hash token dengan masa berlaku tujuh hari dan cookie httpOnly. Pengguna demo bawaan: admin@labaku.example / demo1234 (Owner) dan staff@labaku.example / demo1234 (Staff Produksi). Matriks izin grup (modul × View/Create/Edit/Delete) ditegakkan di endpoint `/api/action` (401 bila belum login, 403 bila tidak berizin) dan layout halaman mengarahkan pengguna tanpa sesi ke halaman login.

## Biaya batch pada actual costing

Actual Costing Work Order memakai biaya batch yang benar-benar dikonsumsi, bukan harga rata-rata material. Saat bahan dikeluarkan (aksi Start, atau Complete bila belum dikeluarkan), batch stok dikonsumsi FIFO dari batch tertua (`consumeBatches` di `multiBom.ts`), sisa batch berkurang, dan biaya batch yang dikonsumsi dicatat per baris material (`consumedCost`). Bila batch tidak mencukupi, kekurangan dinilai dari harga material. Batch dipilih pada tahap persiapan Material Request: baris permintaan menyimpan batch tertua yang masih punya sisa (`batchId`).

## MRP berjenjang dan kebutuhan bersih

`src/services/planning.ts` menghitung kebutuhan bersih tiap komponen setengah jadi: kebutuhan kotor dari BOM dikurangi stok tersedia di gudang tahapnya dan stok dalam perjalanan (PO Row Body terbuka + barang subkon yang belum kembali). Saat Order dikonfirmasi, Work Order induk otomatis membuat Work Order anak (`parentWorkOrderId`) untuk komponen yang kebutuhan bersihnya lebih dari nol, rekursif sampai level terbawah, dan tiap Work Order anak juga membuat Material Request-nya. Kapasitas sederhana per work center dihitung dari total menit routing work order yang belum selesai dibandingkan kapasitas menit harian work center (`workCenters`).

## Subkon: release, penerimaan, 3-Ways Match

Penugasan subkon pada Work Order membentuk PO bertipe WO berstatus Waiting for Approval; persetujuan mengubahnya menjadi Issued. Release to Vendor (`releaseToVendor`) wajib bukti dokumen terunggah (lampiran lewat `/api/upload`) dan memindahkan stok dari gudang tahap ke lokasi Di Subkon (vendor). Penerimaan subkon terblokir sebelum release. Penerimaan mencatat barang bagus dan reject terpisah; tindak lanjut reject dipilih penerima: Rework kembali ke gudang tahap sebelumnya, Scrap keluar stok dengan biaya tercatat, Return tetap di lokasi subkon. 3-Ways Match (`threeWayMatch`) membandingkan jumlah PO, jumlah penerimaan, dan invoice vendor; status Mismatch bila invoice vendor belum ada atau jumlahnya berbeda. Biaya reject Scrap dari penerimaan dan operasi yang terkait masuk Actual Costing sebagai komponen `rejectCost`.

## Custom Products Request

Wizard penyelesaian CPR (`completeCustomRequest`): produk custom masuk katalog dengan BOM yang dipilih (atau dibuat baru) dan Base Price dari COGS BOM; status CPR menjadi Completed dan RFQ asal lanjut ke Quote. RFQ custom tidak membuat Quote otomatis sebelum CPR selesai.

## Guard alur penjualan

Invoice Remaining Payment hanya bisa dibuat sesudah Invoice Down Payment berstatus Paid. Order hanya bisa menjadi Ready to Ship bila detail pengiriman (courier/tracking) sudah terisi. Verifikasi pembayaran invoice berbasis bukti pembayaran yang dicatat pada log dan audit.

## Laporan Analytics

Kelima laporan dihitung di `src/services/reports.ts` dari dokumen sumber dengan definisi tetap dan filter periode (from/to): Financial (Total order dan invoice termasuk pajak pada periode), Inventory (saldo gudang × harga per gudang tahap), Sales Funnel (conversion rate = order / quote), Work Order Monitoring (jumlah per status + beban work center), Procurement & AP (nilai PO terbuka dan umur utang dari tanggal PO). Setiap baris laporan membawa daftar nomor dokumen penyusunnya agar angka bisa ditelusur.

## Model multi-level BOM

Produk punya `productLevel`: Row Body (setengah jadi mentah), Finishing (setengah jadi terfinishing), Final (dijual ke customer). Baris BOM (`BomLine`) punya `materialId` untuk bahan mentah atau `componentProductId` untuk komponen produk setengah jadi yang punya BOM sendiri. `explodeBom` di `src/services/multiBom.ts` meledakkan kebutuhan secara rekursif sampai tersisa bahan mentah saja. Detail BOM menampilkan pohon bertingkat dan hasil ledakan.

Aturan pembulatan: kebutuhan tiap level = quantity × (1 + waste%/100) × qty induk, dan hasil ledakan dipertahankan sebagai pecahan (dibulatkan hanya ke 3 angka desimal untuk membersihkan noise floating point). Pecahan dipakai apa adanya untuk perhitungan biaya, sehingga 1 unit Finishing dengan waste 2% meledak menjadi kebutuhan 1,02 Row Body, bukan 2. Pembulatan ke atas hanya dilakukan saat menulis kuantitas dokumen (baris material Work Order dan Material Request), karena dokumen tidak bisa meminta pecahan unit.

Contoh rantai seed kitchenware: Talenan Mentah (Row Body, prd-4, dari Kayu Jati Afkir + Aksesoris Talenan) → Talenan Finishing (prd-5, dari Row Body + Bahan Finishing 3M) → Talenan Final (Packing dan Aksesoris) (prd-6, dari Finishing + Aksesoris).

## Batas proses per level

Routing seed dibuat per level mengikuti batas proses manufaktur kitchenware:

- Row Body (`rou-2`, 100 menit): Pemotongan Kayu, Pembentukan, Sanding 150, Sanding 240. Berhenti di sanding grit 150-an, paling mentok 240-an.
- Finishing (`rou-3`, 60 menit): Amplas 3M Kasar, Amplas 3M Halus. Berhenti di amplas 3M.
- Produk Final (`rou-4`, 30 menit): Pemasangan Aksesoris, Packing. Hanya packing dan aksesoris.

Routing Talenan Standar (`rou-1`, 190 menit) tetap dipakai produk final satu level (prd-1, prd-2).

## Rumus HPP per level

HPP per unit = biaya material (ledakan BOM × harga material) + biaya proses (menit routing digulung dari bawah × tarif per menit) + biaya subkon per unit + overhead (persentase dari jumlah ketiganya). Konstanta: `laborRatePerMinute` dan `overheadPercent` di `multiBom.ts`. Biaya proses digulung rekursif: proses Finishing mencakup proses Row Body di bawahnya, proses Final mencakup proses Finishing, masing-masing dikali kebutuhan pecahan komponennya.

- HPP Row Body: bahan mentah + proses sampai sanding 240.
- HPP Finishing: material Row Body (lewat ledakan) + material finishing + proses sampai amplas 3M (termasuk proses Row Body).
- HPP Produk Final: material Finishing (lewat ledakan) + komponen tambahan + proses packing dan aksesoris (termasuk proses level di bawahnya).

Forecasted COGS dihitung dari BOM (`forecastedCogs`, `productHpp`). Actual Costing di Work Order dihitung ulang dari ledakan BOM, proses tergulung, dan subkon lewat `actualCosting`: Material Cost, Labor Cost, Subcontract Cost, Overhead, Total Cost, dan HPP per unit = Total Cost / qty. Costing diisi sejak Work Order dibuat dan dihitung ulang saat Work Order selesai (status Confirmed).

## Posting stok Work Order

Saat Work Order diselesaikan (Complete), stok diposting sekali:

- Setiap baris material mengurangi `stockQty` material dan saldo Gudang Bahan (WH-RAW), `issuedQty` diisi sejumlah kebutuhan, dan tercatat sebagai Stock Transaction tipe Issue dengan referensi nomor Work Order.
- Hasil produksi menambah saldo produk di gudang tahapnya: Row Body ke Gudang Row Body (WH-ROW), Finishing ke Gudang Finishing (WH-FNS), Final ke Gudang Produk Final (WH-FIN), dan tercatat sebagai dokumen mutasi hasil produksi dengan dokumen sumber nomor Work Order.

## Alur penjualan dan invoice

Quote Approved membuat Order sekaligus Invoice Down Payment secara otomatis (seperti aplikasi asal). Jumlah invoice dihitung dari Total termasuk pajak: Down Payment = persentase DP × Total, Remaining Payment = Total − Down Payment, sehingga jumlah keduanya selalu sama dengan Total. Satu tipe invoice per order tidak dibuat dobel.

## Alur subkon

Work Order bisa menugaskan operasi ke vendor subkon (`assignSubcontract`): barang dikirim (sentQuantity), kembali (returnedQuantity), biaya jasa per unit masuk HPP. Di sisi procurement, PO bertipe Subkon (`createSubkonPo`) mengirim item ke vendor dengan status pelacakan Sent → Partially Returned → Returned. Penerimaan (`receiveSubcontract`) mencatat jumlah bagus dan reject terpisah; yang bagus kembali dari lokasi Di Subkon ke gudang tahap produknya, yang reject dicatat sebagai RejectRecord dengan tindak lanjut pilihan penerima (Rework/Scrap/Return). Penerimaan PO Subkon juga menyamakan `returnedQuantity` dan status pada penugasan subkon di Work Order terkait (dicocokkan lewat referensi nomor Work Order pada baris PO, atau vendor dan jumlah kirim yang sama).

PO Row Body (`createRowBodyPo`, `receiveRowBody`) membeli barang setengah jadi langsung dari vendor; penerimaan masuk ke gudang tahap produknya (Gudang Row Body atau Gudang Finishing) sehingga stok hasil PO dan hasil produksi sendiri sama-sama bisa dipakai tahap berikutnya.

## Alur gudang

Warehouse mencakup seluruh rantai barang, bukan hanya material. Lokasi stok per tahap: Gudang Bahan (WH-RAW, material mentah), Gudang Row Body (WH-ROW, hasil sanding sampai 240), Gudang Finishing (WH-FNS, hasil sampai amplas 3M), Gudang Produk Final (WH-FIN, sudah packing dan aksesoris). Row Body dan Finishing adalah item stok tersendiri dengan saldo per lokasi di `stockBalances`. Barang yang dikirim ke vendor subkon berpindah ke lokasi "Di Subkon (nama vendor)" (kind Subkon, dibuat sekali per vendor) saat Release to Vendor, tetap terlihat saldonya selama di vendor, dan kembali ke gudang tahap produknya saat Receipt; reject Rework kembali ke gudang tahap sebelumnya, Scrap keluar stok, Return tetap di lokasi subkon.

Semua perpindahan antar lokasi memakai dokumen mutasi (`moveStock`) yang mencatat asal, tujuan, item, kuantitas, tanggal, dan dokumen sumber (nomor Work Order, PO, atau Material Request). Mutasi manual (`mutateStock`) gagal bila stok sumber kurang. Stok opname (`runOpname`) bisa dilakukan per lokasi. Work Order mengonsumsi material dari Gudang Bahan dan komponen setengah jadi dari gudang tahap sebelumnya, lalu memposting hasil ke gudang tahapnya. Material Request memeriksa ketersediaan material di Gudang Bahan. Stock Batches dan Stock Transactions di Materials tetap ada untuk riwayat per material; saldo gudang adalah lapisan lokasi di atasnya.

## Reject

Reject dicatat di dua titik: penerimaan PO/subkon dan penyelesaian operasi Work Order. Setiap catatan memuat jumlah bagus, jumlah reject, alasan, tindak lanjut (Rework kembali ke operasi sebelumnya, Scrap dibuang dengan biaya tercatat sebagai costImpact, Return dikembalikan ke vendor), dan tanggal. Hanya Scrap yang membebankan biaya ke HPP lewat costImpact; stok hanya bertambah sejumlah barang bagus.

## MTO vs MTS

Produk punya `productionMode`. MTS: Work Order bisa dibuat tanpa order pelanggan lewat tombol Create MTS Work Order di halaman produk untuk mengisi stok produk jadi; order pelanggan mengambil dari stok gudang bila tersedia. MTO: Work Order hanya lahir dari Order pelanggan yang dikonfirmasi. Mode tampil di halaman produk, di work order (`productionMode`), dan perencanaan work order.

## Material: Mapping dan Review Bulk Upload serta Stock Opname (2026-12-12)

Pemeriksaan ulang menu Material di aplikasi asal (izin input/upload di akun demo) memverifikasi langkah yang sebelumnya belum terlihat. Tidak ada fitur baru lain di Materials; angka demo 307 material, 33 kategori, 44 UoM hanya perubahan data.

- Bulk Upload: Upload → Mapping (Map Columns, auto-match, kolom AI Recommendation; field sistem SKU, *Material Name, *Category, *ABC Classification, *Material Type, *Unit of Measurement, Status, Description, Stock Risk; tombol Cancel Upload dan Normalize and Review) → Review Data (grid bisa diedit, toggle Show only need attention, search, New Row, hapus baris, pagination, Save as Draft, Import Data). Import membuat material; SKU kosong dibuat otomatis.
- Stock Opname upload: field mapping *Material SKU, *Batch Number, *Counted Quantity, Reason, dengan AI Recommendation dan Confirm Mapping / Cancel Upload. Review memakai grid manual; baris hasil upload boleh SKU/Batch kosong. Create New Batch membuka panel Initial Qty mengikuti Counted Qty sampai Apply, *Purchase Date, *Received Date, Expiry, Cost, Storage, Vendor, lampiran. Apply Stock Opname memunculkan dialog konfirmasi Yes, Apply; hasil Completed dengan kartu Adjusted, New Batch, No Change, Not Applied, tab List dan Logs, tombol Download di header detail, dan tombol Review Batch per baris status Review.
- Database: model `UploadMapping` (`upload_mappings`) dan `BulkUploadRow` (`bulk_upload_rows`) ditambah, kolom panel Create New Batch ditambah ke `material_stock_opname_items`; migrasi `20261212125900_material_mapping_review`. Skema kini 44 model, nama tabel/kolom tetap lowercase snake_case, jalur SQLite dan JSON setara.
- Detail material menampilkan On-Hand Stock, Average Cost, Current Stock Value, dan Total Batches dari batch tersisa. New Material manual: SKU otomatis bila kosong.

Informasi yang masih belum lengkap: isi file Download Template dan Download Stock Count Sheet belum diunduh, Download Invalid Data belum dijalankan, dan submenu Resources "Material Planning" terlihat tetapi belum dibuka/diverifikasi sehingga menunya tidak dibangun.

## Vendors dan Material Requests (2026-12-12)

Pemeriksaan ulang dua menu Resources di aplikasi asal (izin input/upload di akun demo) mengubah beberapa asumsi lama.

Vendors: daftar berkolom Name, Alias, PIC Name, Phone, Status, dengan search nama dan filter Status All/Active/Inactive; aksi atas hanya New Vendor, tanpa bulk upload/export. Form tiga bagian: Vendor Information (*Company Name, Alias, *Status Active/Inactive), Person in Charge (PIC) Information (PIC Name, PIC Email, PIC Phone Number awalan +62), Address & Legal Information (Address, Country, Registration Type Individual/Company/Other, Registration Number (NIB), Tax Identification Number (NPWP)); hanya Company Name dan Status wajib. Detail hanya kartu Vendor Information dan PIC Information dengan tombol Edit Vendor dan Delete, tanpa tab dan tanpa tabel Purchase Orders. Database menambah kolom `alias`, `pic_name`, `pic_email`, `pic_phone` pada `vendors` (migrasi `20261212205200_vendor_pic_fields`); kolom lama `email`/`phone` dipertahankan untuk modul lain dan diisi dari PIC. Tidak ada tipe vendor pemasok/subkon/Row Body di aplikasi asal; kemampuan tambahan labaku (vendor subkon, PO Row Body, lokasi Di Subkon) tetap dipertahankan di modulnya masing-masing dan tidak ditampilkan sebagai field form Vendors. Hapus vendor yang masih dirujuk tetap ditolak.

Material Requests: tidak bisa dibuat manual, request lahir dari Work Order. Daftar punya kartu status yang bisa diklik, search, filter tanggal All Time/Today/Last 7 Days/Last 30 Days/Custom, kolom Request ID, Work Order, Requested By, Requested Date, Status. Detail bertab Material Requests (No, Type badge BOM/Non-BOM, Material nama+SKU, Requested Qty, Fulfillable Qty, Shortage Qty, Status), Related Request, dan Logs linimasa perubahan status. Status header New Request → Preparing → Transferring → Completed, atau Cancelled; status baris Not Started/Completed. Pemetaan status lama labaku: Pending/Partially Fulfilled/Fulfilled menjadi New Request pada saat request dibuat, ketersediaan baris (Available/Partially Available/Not Available) tidak lagi jadi status baris melainkan tetap dihitung sebagai Fulfillable/Shortage terhadap stok tersedia sesudah reservasi di Gudang Bahan, sama dengan MRP. New Request beraksi Cancel Request dan Start Preparation dengan Fulfillable/Shortage tampil "-"; Start Preparation menghitung ulang ketersediaan. Di aplikasi asal tahap sesudah New hanya baca, jadi tombol Start Transferring dan Complete Request adalah tambahan labaku supaya alur bisa selesai; penyelesaian mengisi Fulfillable/Shortage dan menandai baris Completed bila terpenuhi penuh. Tidak ada tombol buat PO dari Shortage. Ledakan BOM multi-level labaku tetap dipertahankan; baris dari kebutuhan work order bertipe BOM, tipe Non-BOM tersedia untuk kebutuhan di luar BOM.

Informasi yang masih belum lengkap: perilaku sesudah Start Preparation dan Cancel Request di aplikasi asal (dialog dan transisi persisnya), detail status Preparing (data demo kosong), perpindahan status sesudah stok diterima, validasi email/telepon vendor termasuk duplikat, dan penghapusan vendor sungguhan di aplikasi asal.
