// Panel alur Stock Opname tingkat material: Upload, Mapping, Review, Apply.
// Sesuai temuan aplikasi asal 2026-12-12: Confirm Mapping, grid review sama
// dengan entri manual, panel Create New Batch, dialog konfirmasi Yes, Apply,
// kartu Adjusted/New Batch/No Change/Not Applied, Download, Review Batch.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  ActivityLog, MaterialStockOpname, MaterialStockOpnameItem, StockBatch, UploadMapping
} from "@/types/models";

// Field sistem tujuan pemetaan, sama dengan service materialUpload.
const opnameFields = [
  { fieldName: "materialSku", fieldLabel: "Material SKU", required: true },
  { fieldName: "batchNumber", fieldLabel: "Batch Number", required: true },
  { fieldName: "countedQty", fieldLabel: "Counted Quantity", required: true },
  { fieldName: "reason", fieldLabel: "Reason", required: false }
];

// Kirim satu aksi ke API dan segarkan halaman.
async function sendAction(action: string, payload: Record<string, string>): Promise<boolean> {
  const response = await fetch("/api/action", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload })
  });
  return response.ok;
}

// Langkah Upload: pilih file CSV lalu Validate File.
function UploadStep() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  async function validateFile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("file") as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const csvText = await file.text();
    const ok = await sendAction("createOpnameUpload", { fileName: file.name, csvText });
    setMessage(ok ? "" : "Gagal memvalidasi file");
    router.refresh();
  }
  return (
    <form onSubmit={validateFile} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="file" name="file" accept=".csv,.xlsx,.xls" required className="rounded border px-2 py-1" />
      <button className="rounded bg-blue-600 px-3 py-1.5 text-white">Validate File</button>
      <span className="text-slate-500">Kolom file: Material SKU, Batch Number, Counted Quantity, Reason</span>
      {message ? <span className="text-red-600">{message}</span> : null}
    </form>
  );
}

// Langkah Mapping dengan AI Recommendation dan Confirm Mapping.
function MappingStep({ opname, mappings }: { opname: MaterialStockOpname; mappings: UploadMapping[] }) {
  const router = useRouter();
  const [choices, setChoices] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    mappings.forEach((item) => { initial[item.sourceColumn] = item.systemField; });
    return initial;
  });
  const [message, setMessage] = useState("");
  async function confirm() {
    const ok = await sendAction("confirmOpnameMapping", { opnameId: opname.id, choicesJson: JSON.stringify([choices]) });
    setMessage(ok ? "" : "Field wajib belum terpetakan semua");
    router.refresh();
  }
  return (
    <div className="text-sm">
      <h2 className="mb-2 font-semibold">Map Columns — {opname.number}</h2>
      <table className="w-full">
        <thead><tr className="text-left text-slate-500"><th className="py-1">File Column</th><th>System Field</th><th>Match</th><th>AI Recommendation</th></tr></thead>
        <tbody>
          {mappings.map((item) => (
            <tr key={item.id} className="border-t">
              <td className="py-1">{item.sourceColumn}</td>
              <td>
                <select value={choices[item.sourceColumn] ?? ""} onChange={(event) => setChoices({ ...choices, [item.sourceColumn]: event.target.value })} className="rounded border px-2 py-1">
                  <option value="">Tidak dipetakan</option>
                  {opnameFields.map((field) => <option key={field.fieldName} value={field.fieldName}>{field.required ? "* " : ""}{field.fieldLabel}</option>)}
                </select>
              </td>
              <td>{item.matchStatus === "auto_matched" ? "Auto matched" : item.matchStatus}</td>
              <td>{item.recommendation || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex gap-2">
        <button onClick={confirm} className="rounded bg-blue-600 px-3 py-1.5 text-white">Confirm Mapping</button>
        {message ? <span className="text-red-600">{message}</span> : null}
      </div>
    </div>
  );
}

// Panel Create New Batch: Initial Qty mengikuti Counted Qty sampai Apply.
function NewBatchPanel({ item, onChange }: { item: MaterialStockOpnameItem; onChange: (field: string, next: string) => void }) {
  const fields = [
    { name: "purchaseDate", label: "* Purchase Date", kind: "date", value: item.purchaseDate ?? "" },
    { name: "receivedDate", label: "* Received Date", kind: "date", value: item.receivedDate ?? "" },
    { name: "expiryDate", label: "Expiry Date", kind: "date", value: item.expiryDate ?? "" },
    { name: "costPerUnit", label: "Cost per Unit (IDR)", kind: "number", value: String(item.costPerUnit) },
    { name: "storageLocation", label: "Storage Location", kind: "text", value: item.storageLocation ?? "" },
    { name: "vendorId", label: "Vendor ID", kind: "text", value: item.vendorId ?? "" },
    { name: "attachmentName", label: "Attachment Name", kind: "text", value: item.attachmentName ?? "" }
  ];
  return (
    <div className="mt-2 grid grid-cols-2 gap-2 rounded border bg-slate-50 p-3 md:grid-cols-4">
      <span className="text-sm">Initial Qty: <strong>{item.countedQty}</strong></span>
      {fields.map((field) => (
        <label key={field.name} className="text-xs text-slate-500">{field.label}
          <input type={field.kind} value={field.value} onChange={(event) => onChange(field.name, event.target.value)} className="mt-0.5 w-full rounded border px-2 py-1 text-sm" />
        </label>
      ))}
    </div>
  );
}

// Langkah Review: grid manual, Save as Draft, Apply dengan dialog Yes, Apply.
function ReviewStep({ opname, initialItems, batches }: { opname: MaterialStockOpname; initialItems: MaterialStockOpnameItem[]; batches: StockBatch[] }) {
  const router = useRouter();
  const [items, setItems] = useState<MaterialStockOpnameItem[]>(initialItems);
  const [confirming, setConfirming] = useState(false);
  const [reviewBatch, setReviewBatch] = useState<StockBatch | undefined>(undefined);
  function changeItem(id: string, field: string, next: string) {
    setItems(items.map((item) => item.id === id
      ? { ...item, [field]: field === "countedQty" || field === "costPerUnit" ? Number(next) || 0 : next }
      : item));
  }
  async function saveDraft() {
    await sendAction("saveOpnameDraft", { opnameId: opname.id, rowsJson: JSON.stringify(items) });
    router.refresh();
  }
  async function apply() {
    await sendAction("saveOpnameDraft", { opnameId: opname.id, rowsJson: JSON.stringify(items) });
    await sendAction("applyMaterialOpname", { opnameId: opname.id });
    setConfirming(false);
    router.refresh();
  }
  return (
    <div className="text-sm">
      <h2 className="mb-2 font-semibold">Review — {opname.number}</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr className="text-left text-slate-500">
            <th className="py-1">Material SKU</th><th>Batch Number</th><th>Initial Qty</th>
            <th>Current Qty</th><th>Counted Qty</th><th>Variance</th><th>Reason</th><th>New Batch</th><th></th>
          </tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t align-top">
                <td className="py-1"><input value={item.materialSku} onChange={(event) => changeItem(item.id, "materialSku", event.target.value)} className="w-28 rounded border px-1 py-0.5" /></td>
                <td><input value={item.batchNumber} disabled={item.createNewBatch} onChange={(event) => changeItem(item.id, "batchNumber", event.target.value)} className="w-28 rounded border px-1 py-0.5 disabled:bg-slate-100" /></td>
                <td>{item.createNewBatch ? item.countedQty : item.initialQty}</td>
                <td>{item.createNewBatch ? 0 : item.beforeQty}</td>
                <td><input type="number" value={item.countedQty} onChange={(event) => changeItem(item.id, "countedQty", event.target.value)} className="w-24 rounded border px-1 py-0.5" /></td>
                <td>{item.countedQty - (item.createNewBatch ? 0 : item.beforeQty)}</td>
                <td><input value={item.reason ?? ""} onChange={(event) => changeItem(item.id, "reason", event.target.value)} className="w-32 rounded border px-1 py-0.5" /></td>
                <td>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={item.createNewBatch}
                      onChange={(event) => setItems(items.map((entry) => entry.id === item.id ? { ...entry, createNewBatch: event.target.checked } : entry))} />
                    Create New Batch
                  </label>
                  {item.createNewBatch ? <NewBatchPanel item={item} onChange={(field, next) => changeItem(item.id, field, next)} /> : null}
                </td>
                <td>
                  <button onClick={() => setReviewBatch(batches.find((batch) => batch.id === item.batchId))} className="rounded border px-2 py-0.5">Review Batch</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reviewBatch ? (
        <div className="mt-3 rounded border bg-slate-50 p-3">
          <strong>Review Batch {reviewBatch.batchNo}</strong>
          <p>Initial Qty {reviewBatch.quantity} · Current Qty {reviewBatch.remainingQty} · Cost/Unit {reviewBatch.costPerUnit} · Status {reviewBatch.status}</p>
          <p>Purchase {reviewBatch.purchaseDate} · Received {reviewBatch.receivedDate} · Expiry {reviewBatch.expiryDate ?? "-"} · Storage {reviewBatch.storageLocation ?? "-"} · Vendor {reviewBatch.vendorId ?? "-"} · PO Ref {reviewBatch.sourcePo || "-"}</p>
          <button onClick={() => setReviewBatch(undefined)} className="mt-1 rounded border px-2 py-0.5">Close</button>
        </div>
      ) : null}
      <div className="mt-3 flex gap-2">
        <button onClick={saveDraft} className="rounded border px-3 py-1.5">Save as Draft</button>
        <button onClick={() => setConfirming(true)} className="rounded bg-blue-600 px-3 py-1.5 text-white">Apply Stock Opname</button>
      </div>
      {confirming ? (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40">
          <div className="rounded-lg bg-white p-5 text-sm shadow">
            <p className="mb-3 font-semibold">Apply this Stock Opname?</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirming(false)} className="rounded border px-3 py-1.5">Keep Editing</button>
              <button onClick={apply} className="rounded bg-blue-600 px-3 py-1.5 text-white">Yes, Apply</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Detail Completed: empat kartu hasil, tab List dan Logs, tombol Download.
function DetailStep({ opname, items, logs }: { opname: MaterialStockOpname; items: MaterialStockOpnameItem[]; logs: ActivityLog[] }) {
  const [tab, setTab] = useState("list");
  const counts: Record<string, number> = { adjusted: 0, new_batch: 0, no_change: 0, not_applied: 0 };
  items.forEach((item) => { if (counts[item.result] !== undefined) counts[item.result] += 1; });
  const cards = [
    { label: "Adjusted", value: counts.adjusted }, { label: "New Batch", value: counts.new_batch },
    { label: "No Change", value: counts.no_change }, { label: "Not Applied", value: counts.not_applied }
  ];
  function download() {
    const lines = ["Material SKU,Batch Number,Initial Qty,Before Qty,Counted Qty,Variance,Result,Reason"];
    items.forEach((item) => lines.push([item.materialSku, item.batchNumber, item.initialQty, item.beforeQty, item.countedQty, item.variance, item.result, item.reason ?? ""].join(",")));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    link.download = opname.number + ".csv";
    link.click();
  }
  return (
    <div className="text-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{opname.number} — {opname.status}</h2>
        <button onClick={download} className="rounded border px-3 py-1.5">Download</button>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border bg-white p-3">
            <div className="text-xl font-bold">{card.value}</div>
            <div className="text-slate-500">{card.label}</div>
          </div>
        ))}
      </div>
      <div className="mb-2 flex gap-2">
        <button onClick={() => setTab("list")} className={"rounded-full px-3 py-1 " + (tab === "list" ? "bg-blue-600 text-white" : "bg-slate-100")}>List</button>
        <button onClick={() => setTab("logs")} className={"rounded-full px-3 py-1 " + (tab === "logs" ? "bg-blue-600 text-white" : "bg-slate-100")}>Logs</button>
      </div>
      {tab === "list" ? (
        <table className="w-full">
          <thead><tr className="text-left text-slate-500"><th className="py-1">SKU</th><th>Batch</th><th>Initial</th><th>Before</th><th>Counted</th><th>Variance</th><th>Result</th><th>Reason</th></tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t">
                <td className="py-1">{item.materialSku}</td><td>{item.batchNumber}</td><td>{item.initialQty}</td>
                <td>{item.beforeQty}</td><td>{item.countedQty}</td><td>{item.variance}</td>
                <td>{item.result}</td><td>{item.reason ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul>{logs.map((log) => <li key={log.id} className="border-t py-1">{log.createdAt} — {log.activity} oleh {log.actorName}</li>)}</ul>
      )}
    </div>
  );
}

// Panel utama: langkah mengikuti status dokumen stock opname aktif.
export function OpnamePanel({ opname, mappings, items, batches, logs }: {
  opname?: MaterialStockOpname; mappings: UploadMapping[];
  items: MaterialStockOpnameItem[]; batches: StockBatch[]; logs: ActivityLog[];
}) {
  const steps = ["Upload", "Mapping", "Review"];
  const activeStep = !opname || opname.status === "cancelled" ? 0 : opname.status === "mapping" ? 1 : 2;
  return (
    <div className="mb-4 rounded-lg border bg-white p-4">
      <div className="mb-3 flex gap-2 text-sm">
        {steps.map((step, index) => (
          <span key={step} className={"rounded-full px-3 py-1 " + (index === activeStep ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500")}>{step}</span>
        ))}
      </div>
      {activeStep === 0 ? <UploadStep /> : null}
      {activeStep === 1 && opname ? <MappingStep opname={opname} mappings={mappings} /> : null}
      {activeStep === 2 && opname && opname.status === "review" ? <ReviewStep opname={opname} initialItems={items} batches={batches} /> : null}
      {activeStep === 2 && opname && opname.status === "completed" ? <DetailStep opname={opname} items={items} logs={logs} /> : null}
    </div>
  );
}
