// Form generik berbasis konfigurasi field untuk halaman buat data.
// Mendukung baris dinamis (tambah/hapus baris) untuk BOM, Routing, RFQ, PO.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Satu field form.
export interface FormField {
  name: string;
  label: string;
  kind: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  options?: { value: string; label: string }[];
  defaultValue?: string;
}

// Properti form generik.
interface FormProps {
  action: string;
  fields: FormField[];
  redirectTo: string;
  submitLabel: string;
  lineFields?: FormField[];
  lineLabel?: string;
}

// Satu input field sesuai jenisnya.
function FieldInput({ field, value, onChange }: { field: FormField; value: string; onChange: (next: string) => void }) {
  if (field.kind === "select") {
    return (
      <select required={field.required} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded border px-2 py-1.5">
        <option value="">Pilih...</option>
        {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    );
  }
  if (field.kind === "textarea") {
    return <textarea value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded border px-2 py-1.5" rows={3} />;
  }
  return <input type={field.kind} required={field.required} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded border px-2 py-1.5" />;
}

// Render form dan kirim ke API aksi saat disimpan.
export function EntityForm({ action, fields, redirectTo, submitLabel, lineFields, lineLabel }: FormProps) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    fields.forEach((field) => { initial[field.name] = field.defaultValue ?? ""; });
    return initial;
  });
  const [lines, setLines] = useState<Record<string, string>[]>(() => {
    if (!lineFields) return [];
    const first: Record<string, string> = {};
    lineFields.forEach((field) => { first[field.name] = field.defaultValue ?? ""; });
    return [first];
  });
  const [error, setError] = useState("");
  function addLine() {
    if (!lineFields) return;
    const blank: Record<string, string> = {};
    lineFields.forEach((field) => { blank[field.name] = field.defaultValue ?? ""; });
    setLines([...lines, blank]);
  }
  function changeLine(index: number, name: string, next: string) {
    setLines(lines.map((line, lineIndex) => lineIndex === index ? { ...line, [name]: next } : line));
  }
  function removeLine(index: number) {
    setLines(lines.filter((_, lineIndex) => lineIndex !== index));
  }
  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    const payload = { ...values };
    if (lineFields) {
      payload.linesJson = JSON.stringify(lines.map((line) => {
        const parsed: Record<string, string | number> = {};
        for (const field of lineFields) {
          parsed[field.name] = field.kind === "number" ? Number(line[field.name] ?? 0) : (line[field.name] ?? "");
        }
        return parsed;
      }));
    }
    const response = await fetch("/api/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, payload }) });
    if (!response.ok) {
      const result = (await response.json()) as { error?: string };
      setError(result.error ?? "Gagal menyimpan");
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }
  return (
    <form onSubmit={submitForm} className="max-w-xl space-y-3 rounded-lg border bg-white p-4">
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {fields.map((field) => (
        <label key={field.name} className="block text-sm">
          <span className="mb-1 block font-medium">{field.label}{field.required ? " *" : ""}</span>
          <FieldInput field={field} value={values[field.name] ?? ""} onChange={(next) => setValues({ ...values, [field.name]: next })} />
        </label>
      ))}
      {lineFields ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{lineLabel ?? "Baris"}</span>
            <button type="button" onClick={addLine} className="rounded border px-2 py-1 text-xs">+ Tambah Baris</button>
          </div>
          {lines.map((line, index) => (
            <div key={index} className="space-y-2 rounded border p-3">
              {lineFields.map((field) => (
                <label key={field.name} className="block text-sm">
                  <span className="mb-1 block font-medium">{field.label}{field.required ? " *" : ""}</span>
                  <FieldInput field={field} value={line[field.name] ?? ""} onChange={(next) => changeLine(index, field.name, next)} />
                </label>
              ))}
              {lines.length > 1 ? <button type="button" onClick={() => removeLine(index)} className="text-xs text-red-600">Hapus baris</button> : null}
            </div>
          ))}
        </div>
      ) : null}
      <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-sm text-white">{submitLabel}</button>
    </form>
  );
}
