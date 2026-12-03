// Form ganti komponen massal: tampilkan jumlah BOM terdampak lalu konfirmasi.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Satu pilihan komponen beserta jumlah BOM aktif yang memakainya.
export interface ComponentOption {
  value: string;
  label: string;
  bomCount: number;
}

// Form ganti satu komponen di semua BOM aktif yang memakainya.
export function ReplaceComponentForm({ options }: { options: ComponentOption[] }) {
  const router = useRouter();
  const [oldItemId, setOldItemId] = useState("");
  const [newItemId, setNewItemId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const affected = options.find((option) => option.value === oldItemId)?.bomCount ?? 0;
  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    if (!oldItemId || !newItemId || oldItemId === newItemId) {
      setMessage("Pilih komponen lama dan komponen baru yang berbeda.");
      return;
    }
    // Konfirmasi jumlah BOM yang akan berubah sebelum menjalankan.
    const confirmed = window.confirm("Komponen ini dipakai di " + affected + " BOM aktif. Ganti semuanya sekarang?");
    if (!confirmed) return;
    setBusy(true);
    const response = await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "replaceComponent", payload: { oldItemId, newItemId } }) });
    setBusy(false);
    if (!response.ok) {
      const result = (await response.json()) as { error?: string };
      setMessage(result.error ?? "Gagal mengganti komponen");
      return;
    }
    setMessage("Komponen diganti di " + affected + " BOM aktif.");
    router.refresh();
  }
  return (
    <form onSubmit={submitForm} className="max-w-xl space-y-3 rounded-lg border bg-white p-4">
      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Komponen Lama *</span>
        <select required value={oldItemId} onChange={(event) => setOldItemId(event.target.value)} className="w-full rounded border px-2 py-1.5">
          <option value="">Pilih...</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label} ({option.bomCount} BOM)</option>)}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Komponen Baru *</span>
        <select required value={newItemId} onChange={(event) => setNewItemId(event.target.value)} className="w-full rounded border px-2 py-1.5">
          <option value="">Pilih...</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      {oldItemId ? <p className="text-xs text-slate-500">Akan mengubah {affected} BOM aktif.</p> : null}
      <button type="submit" disabled={busy} className="rounded bg-blue-600 px-4 py-2 text-sm text-white">Ganti Komponen</button>
    </form>
  );
}
