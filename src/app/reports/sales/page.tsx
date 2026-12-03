// Laporan sales funnel: konversi RFQ dan quote ke order per periode.
import { ListTable, PageHeader } from "@/components/ui";
import { salesFunnel } from "@/services/reports";
import { readStore } from "@/services/store";

// Halaman sales funnel report.
export default async function SalesReportPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const params = await searchParams;
  const data = await readStore();
  const rows = salesFunnel(data, { fromDate: params.from ?? "", toDate: params.to ?? "" });
  return (
    <div>
      <PageHeader title="Sales Funnel Report" />
      <form method="get" className="mb-4 flex gap-2 text-sm">
        <input type="date" name="from" defaultValue={params.from ?? ""} className="rounded border px-2 py-1" />
        <input type="date" name="to" defaultValue={params.to ?? ""} className="rounded border px-2 py-1" />
        <button className="rounded bg-blue-600 px-3 py-1 text-white">Filter</button>
      </form>
      <ListTable headers={["Process Stage", "Count", "Documents"]} rows={rows.map((row, index) => ({ id: String(index), cells: [row.label, row.value, row.documents.join(", ") || "-"] }))} />
      <p className="mt-3 text-xs text-slate-500">Definisi: conversion rate = jumlah order dibagi jumlah quote pada periode.</p>
    </div>
  );
}
