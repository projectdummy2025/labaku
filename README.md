# Labaku

Labaku adalah proyek eksperimen aplikasi MRP (Material Requirements Planning) untuk manufaktur kitchenware. Proyek ini dipakai untuk menguji konsep perencanaan produksi, perhitungan biaya, dan alur gudang pada produksi peralatan dapur berbahan kayu, dari pesanan pelanggan sampai produk jadi siap kirim.

## Tujuan Eksperimen

- Menguji model BOM bertingkat untuk produk kitchenware yang dibuat melalui beberapa level barang setengah jadi.
- Menguji perhitungan HPP (Harga Pokok Produksi) per level produksi.
- Menguji proses subkon atau outsourcing produksi dan pembelian barang setengah jadi dari vendor.
- Menguji alur gudang dengan lokasi stok, mutasi antar gudang, dan stok opname.
- Menguji penanganan reject dalam produksi dan penerimaan barang.
- Menguji dua mode produksi: MTO (Make to Order) dan MTS (Make to Stock).

## Cakupan Modul

- **Dashboard** — ringkasan jumlah dokumen dan pekerjaan yang perlu ditindaklanjuti.
- **Resources** — Materials, Vendors, Customers, dan Material Requests.
- **Manufacturing** — Bill of Materials, Routing, dan Work Order.
- **Product** — Product Catalog dan Custom Products Request.
- **Sales** — RFQ, Quotes, Orders, dan Invoices.
- **Procurement** — Purchase Orders dengan Receipt dan 3-Ways Match.
- **Analytics** — Financial Report, Inventory Report, Sales Funnel Report, Work Order Monitoring, dan Procurement & AP Report.
- **Administration** — User Management, Notification Management, FX Management, dan Company Settings.

Alur bisnis utamanya terhubung dari RFQ yang disetujui menjadi Quote, Quote yang disetujui menjadi Order dan Invoice Down Payment, Order yang dikonfirmasi membentuk Work Order, Work Order membentuk Material Request, kekurangan material ditutup dengan Purchase Order, dan produksi selesai ditutup dengan Invoice pelunasan serta verifikasi pembayaran.

## Konsep Inti yang Dieksperimenkan

### BOM Bertingkat Tiga Lapis

Produk akhir dibangun melalui tiga lapis BOM:

1. **Row Body** — barang setengah jadi awal; prosesnya hanya sampai sanding atau amplas grit 150-an, paling mentok 240-an.
2. **Finishing** — proses lanjutan dari Row Body; hanya sampai amplas 3M.
3. **Produk Final** — produk yang dijual ke pelanggan; hanya bagian packing dan aksesorisnya.

Komponen BOM dapat berupa produk setengah jadi yang memiliki BOM sendiri, dan kebutuhan material dihitung meledak sampai bahan mentah dengan Waste % pada tiap level.

### HPP per Level

HPP dihitung pada tiap level dari biaya material hasil ledakan BOM, biaya proses dari Routing, biaya subkon, dan overhead. HPP Row Body menjadi dasar HPP Finishing, dan HPP Finishing menjadi dasar HPP Produk Final, sehingga biaya bertingkat tergulung dari bawah.

### Subkon dan PO Row Body

Sebagian tahap produksi dapat ditugaskan ke vendor subkon melalui Purchase Order, dengan pelacakan barang yang dikirim dan diterima kembali. Row Body juga dapat dibeli langsung dari vendor melalui Purchase Order sebagai alternatif membuat sendiri, dan stoknya dapat dipakai untuk Finishing sama seperti hasil produksi sendiri.

### Warehouse

Stok dikelola per lokasi gudang (Gudang Bahan, Gudang Setengah Jadi, Gudang Produk Jadi), dengan mutasi antar gudang yang tercatat sebagai dokumen dan stok opname untuk mencatat selisih.

### Reject

Jumlah barang bagus dan reject dicatat terpisah pada penerimaan barang dan penyelesaian operasi, dengan alasan reject dan tindak lanjut berupa rework, scrap, atau return ke vendor.

### MTO dan MTS

Produk memiliki mode produksi Make to Order, di mana Work Order lahir dari Order pelanggan, atau Make to Stock, di mana Work Order dibuat untuk mengisi stok produk jadi dan Order pelanggan dapat dipenuhi dari stok yang tersedia.

## Stack Teknis

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Penyimpanan data JSON lokal

## Cara Menjalankan

```bash
npm install
npm run dev
```

Perintah lain:

```bash
npm test
npm run build
```

## Struktur Folder

```text
src/app/          halaman per modul
src/components/   komponen UI bersama
src/services/     layanan bisnis, perhitungan, dan data
src/types/        model data
docs/             dokumen desain
```

## Status Proyek

Proyek eksperimen yang masih dikembangkan. Batasan saat ini: login masih bersifat demo tanpa autentikasi sungguhan, data tersimpan dalam satu file JSON lokal, dan dokumen yang dapat dicetak memakai halaman cetak browser.
