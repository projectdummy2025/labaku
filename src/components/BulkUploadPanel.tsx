// Panel alur Bulk Upload Material: Upload, Mapping, lalu Review Data.
// Sesuai temuan aplikasi asal 2026-12-12: Map Columns dengan auto-match dan
// AI Recommendation, grid review bisa diedit, Save as Draft, Import Data.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BulkUpload, BulkUploadRow, UploadMapping } from "@/types/models";
// Field sistem tujuan pemetaan, sama dengan service materialUpload.
const bulkFields = [
  { fieldName: "sku", fieldLabel: "SKU", required: false },
  { fieldName: "materialName", fieldLabel: "Material Name", required: true },
  { fieldName: "categoryName", fieldLabel: "Category", required: true },
  { fieldName: "abcClass", fieldLabel: "ABC Classification", required: true },
  { fieldName: "materialType", fieldLabel: "Material Type", required: true },
  { fieldName: "unitName", fieldLabel: "Unit of Measurement", required: true },
  { fieldName: "status", fieldLabel: "Status", required: false },
  { fieldName: "description", fieldLabel: "Description", required: false },
  { fieldName: "stockRisk", fieldLabel: "Stock Risk", required: false }
];

// Kirim satu aksi ke API dan segarkan halaman.
async function sendAction(action: string, payload: Record<string, string>): Promise<boolean> {
  const response = await fetch("/api/action", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload })
  });
  return response.ok;
}

// Langkah Upload: pilih file CSV lalu Analyze File.
function UploadStep() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  async function analyzeFile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("file") as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const csvText = await file.text();
    const ok = await sendAction("createBulkUpload", { fileName: file.name, csvText });
    setMessage(ok ? "" : "Gagal menganalisis file");
    router.refresh();
  }
  return (
    <form onSubmit={analyzeFile} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="file" name="file" accept=".csv,.xlsx,.xls" required className="rounded border px-2 py-1" />
      <button className="rounded bg-blue-600 px-3 py-1.5 text-white">Analyze File</button>
      <span className="text-slate-500">Template kolom: Material Name, SKU, Category, ABC Classification, Material Type, Unit of Measurement, Status, Stock Risk, Description</span>
      {message ? <span className="text-red-600">{message}</span> : null}
    </form>
  );
}

// Langkah Mapping: Map Columns dengan status auto-match dan AI Recommendation.
function MappingStep({ upload, mappings }: { upload: BulkUpload; mappings: UploadMapping[] }) {
  const router = useRouter();
  const [choices, setChoices] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    mappings.forEach((item) => { initial[item.sourceColumn] = item.systemField; });
    return initial;
  });
  const [message, setMessage] = useState("");
  async function normalize() {
    const ok = await sendAction("normalizeBulkUpload", { uploadId: upload.id, choicesJson: JSON.stringify([choices]) });
    setMessage(ok ? "" : "Field wajib belum terpetakan semua");
    router.refresh();
  }
  async function cancel() {
    await sendAction("cancelBulkUpload", { uploadId: upload.id });
    router.refresh();
  }
  return (
    <div className="text-sm">
      <h2 className="mb-2 font-semibold">Map Columns — {upload.fileName}</h2>
      <table className="w-full">
        <thead><tr className="text-left text-slate-500"><th className="py-1">File Column</th><th>System Field</th><th>Match</th><th>AI Recommendation</th></tr></thead>
        <tbody>
          {mappings.map((item) => (
            <tr key={item.id} className="border-t">
              <td className="py-1">{item.sourceColumn}</td>
              <td>
                <select value={choices[item.sourceColumn] ?? ""} onChange={(event) => setChoices({ ...choices, [item.sourceColumn]: event.target.value })} className="rounded border px-2 py-1">
                  <option value="">Tidak dipetakan</option>
                  {bulkFields.map((field) => <option key={field.fieldName} value={field.fieldName}>{field.required ? "* " : ""}{field.fieldLabel}</option>)}
                </select>
              </td>
              <td>{item.matchStatus === "auto_matched" ? "Auto matched" : item.matchStatus}</td>
              <td>{item.recommendation || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex gap-2">
        <button onClick={cancel} className="rounded border px-3 py-1.5">Cancel Upload</button>
        <button onClick={normalize} className="rounded bg-blue-600 px-3 py-1.5 text-white">Normalize and Review</button>
        {message ? <span className="text-red-600">{message}</span> : null}
      </div>
    </div>
  );
}

// Satu sel input grid Review Data.
function RowCell({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return <input value={value} onChange={(event) => onChange(event.target.value)} className="w-full min-w-24 rounded border px-1 py-0.5" />;
}

// Langkah Review: grid bisa diedit, toggle perhatian, New Row, hapus baris.
function ReviewStep({ upload, initialRows }: { upload: BulkUpload; initialRows: BulkUploadRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<BulkUploadRow[]>(initialRows);
  const [onlyAttention, setOnlyAttention] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const visible = rows.filter((row) => {
    if (onlyAttention && row.rowStatus !== "need_attention") return false;
    return (row.materialName + row.sku + row.categoryName).toLowerCase().includes(query.toLowerCase());
  });
  const pageRows = visible.slice(page * pageSize, page * pageSize + pageSize);
  function changeRow(id: string, field: string, next: string) {
    setRows(rows.map((row) => row.id === id ? { ...row, [field]: field === "stockRisk" ? Number(next) || 0 : next } : row));
  }
  function addRow() {
    setRows([...rows, {
      id: "new-" + Date.now(), uploadId: upload.id, rowNumber: rows.length + 1, sku: "",
      materialName: "", categoryName: "", abcClass: "", materialType: "", unitName: "",
      status: "", stockRisk: 0, description: "", rowStatus: "need_attention", sourceData: "{}"
    }]);
  }
  async function saveDraft() {
    await sendAction("saveBulkDraft", { uploadId: upload.id, rowsJson: JSON.stringify(rows) });
    router.refresh();
  }
  async function importData() {
    await sendAction("saveBulkDraft", { uploadId: upload.id, rowsJson: JSON.stringify(rows) });
    await sendAction("importBulkUpload", { uploadId: upload.id });
    router.refresh();
  }
  return (
    <div className="text-sm">
      <h2 className="mb-2 font-semibold">Review Data — {upload.fileName}</h2>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} />
          Show only need attention
        </label>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari..." className="rounded border px-2 py-1" />
        <button onClick={addRow} className="rounded border px-3 py-1">New Row</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr className="text-left text-slate-500">
            <th className="py-1">Material Name</th><th>SKU</th><th>Category</th><th>ABC</th>
            <th>Material Type</th><th>Unit of Measurement</th><th>Status</th><th>Stock Risk</th><th>Description</th><th>Row Status</th><th></th>
          </tr></thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.id} className="border-t align-top">
                <td className="py-1"><RowCell value={row.materialName} onChange={(next) => changeRow(row.id, "materialName", next)} /></td>
                <td><RowCell value={row.sku} onChange={(next) => changeRow(row.id, "sku", next)} /></td>
                <td><RowCell value={row.categoryName} onChange={(next) => changeRow(row.id, "categoryName", next)} /></td>
                <td><RowCell value={row.abcClass} onChange={(next) => changeRow(row.id, "abcClass", next)} /></td>
                <td><RowCell value={row.materialType} onChange={(next) => changeRow(row.id, "materialType", next)} /></td>
                <td><RowCell value={row.unitName} onChange={(next) => changeRow(row.id, "unitName", next)} /></td>
                <td><RowCell value={row.status} onChange={(next) => changeRow(row.id, "status", next)} /></td>
                <td><RowCell value={String(row.stockRisk)} onChange={(next) => changeRow(row.id, "stockRisk", next)} /></td>
                <td><RowCell value={row.description} onChange={(next) => changeRow(row.id, "description", next)} /></td>
                <td>{row.rowStatus}{row.errorMessage ? <span className="block text-xs text-red-600">{row.errorMessage}</span> : null}</td>
                <td><button onClick={() => setRows(rows.filter((item) => item.id !== row.id))} className="rounded border px-2 py-0.5 text-red-600">Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
        <span>Showing {visible.length === 0 ? 0 : page * pageSize + 1}-{Math.min(visible.length, page * pageSize + pageSize)} of {visible.length}</span>
        <span className="flex gap-2">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded border px-2 py-0.5 disabled:opacity-40">Prev</button>
          <button disabled={(page + 1) * pageSize >= visible.length} onClick={() => setPage(page + 1)} className="rounded border px-2 py-0.5 disabled:opacity-40">Next</button>
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={saveDraft} className="rounded border px-3 py-1.5">Save as Draft</button>
        <button onClick={importData} className="rounded bg-blue-600 px-3 py-1.5 text-white">Import Data</button>
      </div>
    </div>
  );
}

// Panel utama: langkah mengikuti status dokumen bulk upload aktif.
export function BulkUploadPanel({ upload, mappings, rows }: { upload?: BulkUpload; mappings: UploadMapping[]; rows: BulkUploadRow[] }) {
  const steps = ["Upload", "Mapping", "Review"];
  const activeStep = !upload || upload.status === "completed" || upload.status === "cancelled" ? 0 : upload.status === "mapping" ? 1 : 2;
  return (
    <div className="mb-4 rounded-lg border bg-white p-4">
      <div className="mb-3 flex gap-2 text-sm">
        {steps.map((step, index) => (
          <span key={step} className={"rounded-full px-3 py-1 " + (index === activeStep ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500")}>{step}</span>
        ))}
      </div>
      {activeStep === 0 ? <UploadStep /> : null}
      {activeStep === 1 && upload ? <MappingStep upload={upload} mappings={mappings} /> : null}
      {activeStep === 2 && upload ? <ReviewStep upload={upload} initialRows={rows} /> : null}
    </div>
  );
}
