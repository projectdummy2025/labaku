// Form upload lampiran ke /api/upload.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Render form upload satu berkas untuk satu entitas.
export function UploadForm({ entity, entityId }: { entity: string; entityId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  async function submitUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("entity", entity);
    form.set("entityId", entityId);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const result = (await response.json()) as { ok: boolean; attachmentId?: string; error?: string };
    setMessage(result.ok ? "Terunggah: " + result.attachmentId : (result.error ?? "Gagal upload"));
    router.refresh();
  }
  return (
    <form onSubmit={submitUpload} className="flex items-center gap-2 text-sm">
      <input type="file" name="file" required className="rounded border px-2 py-1" />
      <button className="rounded bg-blue-600 px-3 py-1 text-white">Upload</button>
      {message ? <span>{message}</span> : null}
    </form>
  );
}
