// Halaman Bulk Upload Material: riwayat dan alur Upload, Mapping, Review.
import Link from "next/link";
import { BulkUploadPanel } from "@/components/BulkUploadPanel";
import { ListTable, PageHeader, StatusBadge } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman bulk upload; dokumen aktif dipilih lewat query id atau yang terbaru.
export default async function BulkUploadPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const data = await readStore();
  const active = data.bulkUploads.find((item) => item.id === id)
    ?? [...data.bulkUploads].reverse().find((item) => item.status === "mapping" || item.status === "review")
    ?? [...data.bulkUploads].reverse()[0];
  const mappings = active ? data.uploadMappings.filter((item) => item.refType === "bulk_upload" && item.refId === active.id) : [];
  const rows = active ? data.bulkUploadRows.filter((item) => item.uploadId === active.id) : [];
  const history = [...data.bulkUploads].reverse().map((upload) => ({
    id: upload.id,
    href: "/materials/bulk-upload?id=" + upload.id,
    cells: [upload.fileName, upload.uploadId, upload.createdAt, upload.createdBy, upload.totalData,
      upload.importedData + " imported, " + upload.invalidData + " invalid",
      <StatusBadge key="s" value={upload.status} />]
  }));
  return (
    <div>
      <PageHeader title="Bulk Upload" />
      <p className="mb-3 text-sm"><Link href="/materials" className="text-blue-600">← Materials</Link></p>
      <BulkUploadPanel upload={active} mappings={mappings} rows={rows} />
      <ListTable headers={["File Name", "Upload ID", "Created At", "Created By", "Total Data", "Result", "Status"]} rows={history} />
    </div>
  );
}
