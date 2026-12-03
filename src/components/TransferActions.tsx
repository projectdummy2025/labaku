// Tombol aksi dokumen transfer: kirim, terima dengan jumlah terima, batalkan.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Properti tombol aksi transfer.
interface TransferProps {
  transferId: string;
  status: string;
  shippedQuantity: number;
}

// Kirim satu aksi transfer ke server dan segarkan tampilan.
export function TransferActions({ transferId, status, shippedQuantity }: TransferProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [received, setReceived] = useState(String(shippedQuantity));
  const [error, setError] = useState("");
  async function runAction(action: string, payload: Record<string, string>) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, payload }) });
    setBusy(false);
    if (!response.ok) {
      const result = (await response.json()) as { error?: string };
      setError(result.error ?? "Aksi gagal");
      return;
    }
    router.refresh();
  }
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1">
        {status === "Draft" ? (
          <button disabled={busy} onClick={() => runAction("shipTransfer", { transferId })} className="rounded bg-blue-600 px-2 py-1 text-xs text-white">Kirim</button>
        ) : null}
        {status === "In Transit" ? (
          <>
            <input type="number" value={received} onChange={(event) => setReceived(event.target.value)} className="w-20 rounded border px-2 py-1 text-xs" aria-label="Jumlah diterima" />
            <button disabled={busy} onClick={() => runAction("receiveTransfer", { transferId, receivedQuantity: received })} className="rounded bg-green-600 px-2 py-1 text-xs text-white">Terima</button>
          </>
        ) : null}
        {status === "Draft" || status === "In Transit" ? (
          <button disabled={busy} onClick={() => runAction("cancelTransfer", { transferId })} className="rounded bg-red-600 px-2 py-1 text-xs text-white">Batalkan</button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
