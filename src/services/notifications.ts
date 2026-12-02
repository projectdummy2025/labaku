// Notifikasi dalam aplikasi yang benar-benar terpicu peristiwa bisnis.
import type { StoreData } from "@/types/models";
import { logMessage, makeId, nowText, todayText } from "./store";

// Picu notifikasi untuk satu peristiwa bila aturannya aktif dan kanal In-App.
export function triggerNotification(data: StoreData, event: string, message: string): void {
  const rule = data.notificationRules.find((item) => item.event === event && item.enabled && item.channel === "In-App");
  if (!rule) return;
  data.notifications = data.notifications ?? [];
  data.notifications.push({
    id: makeId("ntf"), event, message, recipients: rule.recipients, read: false, createdAt: nowText()
  });
  logMessage("Notification triggered " + event + " " + message);
}

// Periksa material di bawah ambang stok rendah dan picu notifikasi sekali per material per hari.
export function scanLowStock(data: StoreData): void {
  for (const material of data.materials) {
    if (material.lowStockThreshold <= 0) continue;
    if (material.stockQty > material.lowStockThreshold) continue;
    const message = "Stok " + material.name + " rendah: " + material.stockQty + " " + material.unit;
    const already = (data.notifications ?? []).some((item) => item.message === message && item.createdAt.slice(0, 10) === todayText());
    if (!already) triggerNotification(data, "Low Stock", message);
  }
}

// Periksa invoice Issued yang sudah melewati jatuh tempo.
export function scanDueInvoices(data: StoreData): void {
  for (const invoice of data.invoices) {
    if (invoice.status !== "Issued") continue;
    if (!invoice.dueDate || invoice.dueDate >= todayText()) continue;
    const message = "Invoice " + invoice.number + " jatuh tempo " + invoice.dueDate;
    const already = (data.notifications ?? []).some((item) => item.message === message && item.createdAt.slice(0, 10) === todayText());
    if (!already) triggerNotification(data, "Invoice Due", message);
  }
}

// Tandai satu notifikasi sudah dibaca.
export function markRead(data: StoreData, notificationId: string): boolean {
  const item = (data.notifications ?? []).find((entry) => entry.id === notificationId);
  if (!item) return false;
  item.read = true;
  return true;
}
