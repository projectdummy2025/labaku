// Form generik berbasis konfigurasi field untuk halaman buat data.
// Mendukung baris dinamis (tambah/hapus baris) untuk BOM, Routing, RFQ, PO.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Satu field form.
export interface FormField {
  name: string;
  label: string;
  kind: "text" | "number" | "date" | "select" | "textarea" | "checkbox";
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
  // Nilai awal baris untuk form edit; kosong berarti satu baris kosong.
  initialLines?: Record<string, string>[];
  // Kelompok baris kedua (misalnya scrap BOM), dikirim sebagai secondLinesJson.
  secondLineFields?: FormField[];
  secondLineLabel?: string;
  initialSecondLines?: Record<string, string>[];
}

// Satu input field sesuai jenisnya.
function FieldInput({ field, value, onChange }: { field: FormField; value: string; onChange: (next: string) => void }) {
  if (field.kind === "checkbox") {
    return <input type="checkbox" checked={value === "true"} onChange={(event) => onChange(event.target.checked ? "true" : "false")} className="h-4 w-4" />;
  }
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

// Satu baris kosong dari daftar field baris.
function blankLine(lineFields: FormField[]): Record<string, string> {
  const blank: Record<string, string> = {};
  lineFields.forEach((field) => { blank[field.name] = field.defaultValue ?? ""; });
  return blank;
}

// Ubah baris form menjadi JSON siap kirim; angka dan checkbox dikonversi.
function linesToJson(lineFields: FormField[], lines: Record<string, string>[]): string {
  return JSON.stringify(lines.map((line) => {
    const parsed: Record<string, string | number | boolean> = {};
    for (const field of lineFields) {
      if (field.kind === "number") parsed[field.name] = Number(line[field.name] ?? 0);
      else if (field.kind === "checkbox") parsed[field.name] = line[field.name] === "true";
      else parsed[field.name] = line[field.name] ?? "";
    }
    return parsed;
  }));
}

// Render form dan kirim ke API aksi saat disimpan.
export function EntityForm({ action, fields, redirectTo, submitLabel, lineFields, lineLabel, initialLines, secondLineFields, secondLineLabel, initialSecondLines }: FormProps) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    fields.forEach((field) => { initial[field.name] = field.defaultValue ?? ""; });
    return initial;
  });
  const [lines, setLines] = useState<Record<string, string>[]>(() => {
    if (!lineFields) return [];
    return initialLines && initialLines.length > 0 ? initialLines : [blankLine(lineFields)];
  });
  const [secondLines, setSecondLines] = useState<Record<string, string>[]>(() => {
    if (!secondLineFields) return [];
    return initialSecondLines ?? [];
  });
  const [error, setError] = useState("");
  function addLine() {
    if (!lineFields) return;
    setLines([...lines, blankLine(lineFields)]);
  }
  function changeLine(index: number, name: string, next: string) {
    setLines(lines.map((line, lineIndex) => lineIndex === index ? { ...line, [name]: next } : line));
  }
  function removeLine(index: number) {
    setLines(lines.filter((_, lineIndex) => lineIndex !== index));
  }
  function addSecondLine() {
    if (!secondLineFields) return;
    setSecondLines([...secondLines, blankLine(secondLineFields)]);
  }
  function changeSecondLine(index: number, name: string, next: string) {
    setSecondLines(secondLines.map((line, lineIndex) => lineIndex === index ? { ...line, [name]: next } : line));
  }
  function removeSecondLine(index: number) {
    setSecondLines(secondLines.filter((_, lineIndex) => lineIndex !== index));
  }
  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    const payload = { ...values };
    if (lineFields) payload.linesJson = linesToJson(lineFields, lines);
    if (secondLineFields) payload.secondLinesJson = linesToJson(secondLineFields, secondLines);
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
      {secondLineFields ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{secondLineLabel ?? "Baris Tambahan"}</span>
            <button type="button" onClick={addSecondLine} className="rounded border px-2 py-1 text-xs">+ Tambah Baris</button>
          </div>
          {secondLines.map((line, index) => (
            <div key={index} className="space-y-2 rounded border p-3">
              {secondLineFields.map((field) => (
                <label key={field.name} className="block text-sm">
                  <span className="mb-1 block font-medium">{field.label}{field.required ? " *" : ""}</span>
                  <FieldInput field={field} value={line[field.name] ?? ""} onChange={(next) => changeSecondLine(index, field.name, next)} />
                </label>
              ))}
              <button type="button" onClick={() => removeSecondLine(index)} className="text-xs text-red-600">Hapus baris</button>
            </div>
          ))}
        </div>
      ) : null}
      <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-sm text-white">{submitLabel}</button>
    </form>
  );
}
