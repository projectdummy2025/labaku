// Jejak audit: siapa mengubah apa, kapan, pada dokumen inti.
import type { StoreData } from "@/types/models";
import { logMessage, makeId, nowText } from "./store";

// Catat satu entri audit dan tulis log sistem dengan format baku.
export function recordAudit(data: StoreData, actor: string, entity: string, entityId: string, action: string, detail: string): void {
  data.auditEntries = data.auditEntries ?? [];
  data.auditEntries.push({
    id: makeId("aud"), actor, entity, entityId, action, detail, createdAt: nowText()
  });
  logMessage(actor + " " + action + " " + entity + " " + entityId + " " + detail);
}

// Ambil entri audit untuk satu dokumen, terbaru di akhir.
export function auditTrail(data: StoreData, entity: string, entityId: string): StoreData["auditEntries"] {
  return (data.auditEntries ?? []).filter((item) => item.entity === entity && item.entityId === entityId);
}
