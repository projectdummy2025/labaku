// Komponen tampilan bersama: badge status, kartu ringkasan, tabel daftar.
"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

// Badge kecil untuk status dokumen.
export function StatusBadge({ value }: { value: string }) {
  const color = value.includes("Approved") || value === "Paid" || value === "Completed" || value === "Fulfilled" || value === "Available" || value === "BOM" || value === "Active"
    ? "bg-green-100 text-green-800"
    : value.includes("Cancelled") || value.includes("Rejected") || value === "Void" || value === "Not Available"
      ? "bg-red-100 text-red-800"
      : "bg-amber-100 text-amber-800";
  return <span className={"rounded-full px-2 py-0.5 text-xs " + color}>{value}</span>;
}

// Satu kartu ringkasan status yang bisa diklik.
export function SummaryCard({ label, count, href }: { label: string; count: number; href?: string }) {
  const content = (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="text-2xl font-bold">{count}</div>
      <div className="text-sm text-slate-500">{label}</div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

// Baris tabel daftar generik.
export interface TableRow {
  id: string;
  cells: ReactNode[];
  href?: string;
  searchText?: string;
  sortValues?: (string | number)[];
}

// Jumlah baris per halaman tabel.
const pageSize = 10;

// Tabel daftar dengan pencarian, sortir kolom, dan pagination sungguhan.
export function ListTable({ headers, rows }: { headers: string[]; rows: TableRow[] }) {
  const [query, setQuery] = useState("");
  const [sortIndex, setSortIndex] = useState(-1);
  const [sortAscending, setSortAscending] = useState(true);
  const [page, setPage] = useState(0);
  const visible = useMemo(() => {
    const filtered = rows.filter((row) => {
      if (!query) return true;
      const text = (row.searchText ?? row.cells.map((cell) => String(cell)).join(" ")).toLowerCase();
      return text.includes(query.toLowerCase());
    });
    if (sortIndex < 0) return filtered;
    return [...filtered].sort((a, b) => {
      const left = a.sortValues?.[sortIndex] ?? String(a.cells[sortIndex] ?? "");
      const right = b.sortValues?.[sortIndex] ?? String(b.cells[sortIndex] ?? "");
      const compared = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
      return sortAscending ? compared : -compared;
    });
  }, [rows, query, sortIndex, sortAscending]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = visible.slice(safePage * pageSize, safePage * pageSize + pageSize);
  function toggleSort(index: number) {
    if (sortIndex === index) setSortAscending(!sortAscending);
    else { setSortIndex(index); setSortAscending(true); }
  }
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <div className="border-b px-3 py-2">
        <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Cari..." className="w-full max-w-xs rounded border px-2 py-1 text-sm" />
      </div>
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left">
          <tr>
            {headers.map((header, index) => (
              <th key={header} className="cursor-pointer px-3 py-2 font-medium" onClick={() => toggleSort(index)}>
                {header}{sortIndex === index ? (sortAscending ? " ↑" : " ↓") : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pageRows.map((row) => (
            <tr key={row.id} className="border-t hover:bg-slate-50">
              {row.cells.map((cell, index) => (
                <td key={index} className="px-3 py-2">
                  {index === 0 && row.href ? <Link href={row.href} className="text-blue-600">{cell}</Link> : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-500">
        <span>Showing {visible.length === 0 ? 0 : safePage * pageSize + 1}-{Math.min(visible.length, safePage * pageSize + pageSize)} of {visible.length}</span>
        <span className="flex gap-2">
          <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="rounded border px-2 py-0.5 disabled:opacity-40">Prev</button>
          <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} className="rounded border px-2 py-0.5 disabled:opacity-40">Next</button>
        </span>
      </div>
    </div>
  );
}

// Judul halaman dengan tombol aksi kanan atas.
export function PageHeader({ title, actionHref, actionLabel }: { title: string; actionHref?: string; actionLabel?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h1 className="text-2xl font-bold">{title}</h1>
      {actionHref ? <Link href={actionHref} className="rounded bg-blue-600 px-4 py-2 text-sm text-white">{actionLabel}</Link> : null}
    </div>
  );
}

// Bagian kartu berisi judul dan konten.
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-lg border bg-white p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

// Pasangan label dan nilai untuk halaman detail.
export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between border-b py-1 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
