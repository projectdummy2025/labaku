// Tombol aksi klien yang memanggil API aksi lalu memuat ulang halaman.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Properti tombol aksi.
interface ActionProps {
  action: string;
  payload: Record<string, string>;
  label: string;
  tone?: string;
}

// Kirim satu aksi ke server dan segarkan tampilan.
export function ActionButton({ action, payload, label, tone }: ActionProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const style = tone === "danger" ? "bg-red-600" : tone === "plain" ? "bg-slate-600" : "bg-blue-600";
  async function runAction() {
    setBusy(true);
    await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, payload }) });
    setBusy(false);
    router.refresh();
  }
  return (
    <button onClick={runAction} disabled={busy} className={"rounded px-3 py-1.5 text-sm text-white " + style}>
      {busy ? "..." : label}
    </button>
  );
}
