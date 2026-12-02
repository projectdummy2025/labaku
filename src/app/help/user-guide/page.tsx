// User guide 12 langkah alur aplikasi.
import { PageHeader, Section } from "@/components/ui";

// Daftar langkah panduan.
const steps = [
  { title: "1. Setup", text: "Atur Company Settings, mata uang, dan pengguna." },
  { title: "2. Master Data", text: "Isi Materials, Vendors, Customers, dan Products." },
  { title: "3. BOM & Routing", text: "Buat Bill of Materials dan Routing operasi produksi." },
  { title: "4. RFQ", text: "Catat permintaan penawaran dari customer." },
  { title: "5. Quote", text: "Setujui RFQ untuk membuat Quote, lalu setujui Quote." },
  { title: "6. Order", text: "Quote yang disetujui menjadi Order; konfirmasi order." },
  { title: "7. Work Order & Material Request", text: "Order terkonfirmasi membuat Work Order dan Material Request." },
  { title: "8. Procurement", text: "Buat Purchase Order untuk kekurangan material, terima barang, lakukan 3-Ways Match." },
  { title: "9. Invoice & Payment", text: "Buat invoice DP dan pelunasan, verifikasi pembayaran." },
  { title: "10. Shipment", text: "Isi detail pengiriman dan ubah status order." },
  { title: "11. Analytics", text: "Pantau laporan keuangan, inventori, funnel, dan monitoring." },
  { title: "12. Administration", text: "Kelola user groups, notifikasi, FX, dan pengaturan perusahaan." }
];

// Halaman user guide.
export default function UserGuidePage() {
  return (
    <div>
      <PageHeader title="User Guide" />
      {steps.map((step) => (
        <Section key={step.title} title={step.title}>
          <p className="text-sm">{step.text}</p>
        </Section>
      ))}
    </div>
  );
}
