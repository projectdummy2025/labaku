// Laporan Analytics dihitung dari dokumen sumber dengan definisi tetap.
// Setiap angka bisa ditelusur ke nomor dokumen penyusunnya.
import type { StoreData } from "@/types/models";
import { salesSummary } from "./calculations";

// Rentang periode laporan, format YYYY-MM-DD, kosong berarti tanpa batas.
export interface ReportPeriod {
  fromDate: string;
  toDate: string;
}

// Periksa apakah tanggal dokumen masuk periode laporan.
function inPeriod(date: string, period: ReportPeriod): boolean {
  if (period.fromDate && date < period.fromDate) return false;
  if (period.toDate && date > period.toDate) return false;
  return true;
}

// Satu baris laporan yang bisa ditelusur ke dokumen sumber.
export interface ReportRow {
  label: string;
  value: number;
  documents: string[];
}

// Financial Report: nilai order dan invoice per periode, pelanggan teratas.
// Definisi: nilai order = Total (subtotal sesudah diskon + pajak) semua order
// pada periode; nilai invoice = Total semua invoice non-Void pada periode.
export function financialReport(data: StoreData, period: ReportPeriod): ReportRow[] {
  const orders = data.orders.filter((item) => inPeriod(item.createdAt, period));
  const invoices = data.invoices.filter((item) => item.status !== "Void" && inPeriod(item.issueDate, period));
  const orderValue = orders.reduce((sum, order) => sum + salesSummary(order.lines, data.company.taxRatePercent).total, 0);
  const invoiceValue = invoices.reduce((sum, invoice) => sum + salesSummary(invoice.lines, invoice.taxRatePercent).total, 0);
  const paidValue = invoices.filter((item) => item.status === "Paid").reduce((sum, invoice) => sum + salesSummary(invoice.lines, invoice.taxRatePercent).total, 0);
  return [
    { label: "Nilai Order", value: orderValue, documents: orders.map((item) => item.number) },
    { label: "Nilai Invoice", value: invoiceValue, documents: invoices.map((item) => item.number) },
    { label: "Invoice Terbayar", value: paidValue, documents: invoices.filter((item) => item.status === "Paid").map((item) => item.number) }
  ];
}

// Inventory Report: nilai stok per gudang dan material teratas.
// Definisi: nilai material = stockQty x harga material; nilai produk
// setengah jadi dan final = saldo gudang x harga katalog produk.
export function inventoryReport(data: StoreData): ReportRow[] {
  const rows: ReportRow[] = [];
  for (const warehouse of data.warehouses) {
    let value = 0;
    const documents: string[] = [];
    for (const balance of data.stockBalances.filter((item) => item.warehouseId === warehouse.id)) {
      const price = balance.itemType === "Material"
        ? data.materials.find((item) => item.id === balance.itemId)?.price ?? 0
        : data.products.find((item) => item.id === balance.itemId)?.price ?? 0;
      value += balance.quantity * price;
      documents.push(balance.itemId);
    }
    rows.push({ label: warehouse.name, value: Math.round(value), documents });
  }
  return rows;
}

// Sales Funnel Report: konversi RFQ ke Quote ke Order pada periode.
// Definisi: conversion rate = jumlah order / jumlah quote x 100%.
export function salesFunnel(data: StoreData, period: ReportPeriod): ReportRow[] {
  const rfqs = data.requestsForQuote.filter((item) => inPeriod(item.createdAt, period));
  const quotes = data.quotes.filter((item) => inPeriod(item.createdAt, period));
  const orders = data.orders.filter((item) => inPeriod(item.createdAt, period));
  const approvedQuotes = quotes.filter((item) => item.status === "Approved");
  const rate = quotes.length > 0 ? Math.round((orders.length / quotes.length) * 100) : 0;
  return [
    { label: "RFQ", value: rfqs.length, documents: rfqs.map((item) => item.number) },
    { label: "Quote", value: quotes.length, documents: quotes.map((item) => item.number) },
    { label: "Quote Approved", value: approvedQuotes.length, documents: approvedQuotes.map((item) => item.number) },
    { label: "Order", value: orders.length, documents: orders.map((item) => item.number) },
    { label: "Conversion Rate %", value: rate, documents: orders.map((item) => item.number) }
  ];
}

// Work Order Monitoring: jumlah work order per status pada periode.
export function workOrderReport(data: StoreData, period: ReportPeriod): ReportRow[] {
  const orders = data.workOrders.filter((item) => inPeriod(item.createdAt, period));
  const statuses = ["Not Started", "Ready to Process", "In Progress", "Completed", "Cancelled"];
  return statuses.map((status) => ({
    label: status,
    value: orders.filter((item) => item.status === status).length,
    documents: orders.filter((item) => item.status === status).map((item) => item.number)
  }));
}

// Procurement & AP Report: nilai PO terbuka dan umur utang vendor.
// Definisi umur: selisih hari dari tanggal PO ke hari ini untuk PO belum Paid.
export function procurementReport(data: StoreData, period: ReportPeriod): ReportRow[] {
  const orders = data.purchaseOrders.filter((item) => inPeriod(item.poDate, period));
  const openOrders = orders.filter((item) => item.paymentStatus !== "Paid" && item.status !== "Cancelled");
  const openValue = openOrders.reduce((sum, po) => sum + po.lines.reduce((lineSum, line) => lineSum + line.quantity * line.unitPrice, 0), 0);
  const buckets: ReportRow[] = [
    { label: "Current (0-30 hari)", value: 0, documents: [] },
    { label: "31-60 hari", value: 0, documents: [] },
    { label: "61+ hari", value: 0, documents: [] }
  ];
  const today = Date.now();
  for (const po of openOrders) {
    const ageDays = Math.floor((today - new Date(po.poDate).getTime()) / 86400000);
    const amount = po.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
    const bucket = ageDays <= 30 ? buckets[0] : ageDays <= 60 ? buckets[1] : buckets[2];
    bucket.value += amount;
    bucket.documents.push(po.number);
  }
  return [{ label: "Nilai PO Terbuka", value: openValue, documents: openOrders.map((item) => item.number) }, ...buckets];
}
