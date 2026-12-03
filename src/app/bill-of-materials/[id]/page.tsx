// Detail BOM: materials, routing, forecasted COGS, activity log.
import Link from "next/link";
import { ActionButton } from "@/components/ActionButton";
import { ReplaceComponentForm } from "@/components/ReplaceComponentForm";
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section } from "@/components/ui";
import { forecastedCogs, formatRupiah } from "@/services/calculations";
import { bomLocked, countComponentBoms, explodeBom, findBom, productHpp } from "@/services/multiBom";
import { readStore } from "@/services/store";
import type { StoreData } from "@/types/models";

// Render pohon BOM bertingkat secara rekursif.
function BomTree({ data, productId, depth }: { data: StoreData; productId: string; depth: number }) {
  const bom = findBom(data, productId);
  if (!bom) return null;
  return (
    <ul className="list-disc pl-5 text-sm">
      {bom.lines.map((line, index) => {
        const label = line.componentProductId
          ? (data.products.find((p) => p.id === line.componentProductId)?.name ?? line.componentProductId) + " x" + line.quantity + " (waste " + line.wastePercent + "%)"
          : (data.materials.find((m) => m.id === line.materialId)?.name ?? line.materialId) + " x" + line.quantity + " " + line.unit + " (waste " + line.wastePercent + "%)";
        return (
          <li key={index}>
            {label}
            {line.componentProductId && depth < 5 ? <BomTree data={data} productId={line.componentProductId} depth={depth + 1} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

// Halaman detail satu BOM.
export default async function BomDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const data = await readStore();
  const bom = data.billOfMaterials.find((item) => item.id === id);
  if (!bom) return <p>BOM tidak ditemukan.</p>;
  const routing = data.routings.find((item) => item.id === bom.routingId);
  const locked = bomLocked(data, bom.id);
  const componentOptions = [
    ...data.materials.map((m) => ({ value: m.id, label: "Material - " + m.name, bomCount: countComponentBoms(data, m.id) })),
    ...data.products.map((p) => ({ value: p.id, label: "Product - " + p.name, bomCount: countComponentBoms(data, p.id) }))
  ];
  const tabs = [
    { key: "materials", label: "Materials", content: (
      <div>
        <ListTable headers={["Material", "Quantity", "Unit", "Waste %", "Do Not Explode"]} rows={bom.lines.map((line, index) => ({ id: String(index), cells: [
          line.componentProductId
            ? (data.products.find((p) => p.id === line.componentProductId)?.name ?? line.componentProductId)
            : (data.materials.find((m) => m.id === line.materialId)?.name ?? line.materialId),
          line.quantity, line.unit, line.wastePercent, line.doNotExplode ? "Ya" : "-"
        ] }))} />
        {(bom.scrapLines ?? []).length > 0 ? (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">Scrap / By-Product</h3>
            <ListTable headers={["Material", "Quantity", "Recovery Rate %"]} rows={(bom.scrapLines ?? []).map((line, index) => ({ id: String(index), cells: [data.materials.find((m) => m.id === line.materialId)?.name ?? line.materialId, line.quantity, line.recoveryRatePercent] }))} />
          </div>
        ) : null}
      </div>
    )},
    { key: "replace", label: "Ganti Komponen", content: (
      <div>
        <p className="mb-3 text-sm text-slate-500">Ganti satu komponen di semua BOM aktif yang memakainya. Jumlah BOM terdampak ditampilkan sebelum konfirmasi.</p>
        <ReplaceComponentForm options={componentOptions} />
      </div>
    )},
    { key: "routing", label: "Routing", content: (
      <ListTable headers={["Operation", "Work Center", "Setup Time", "Run Time"]} rows={(routing?.operations ?? []).map((op, index) => ({ id: String(index), cells: [op.name, op.workCenter, op.setupMinutes + " min", op.runMinutes + " min"] }))} />
    )},
    { key: "tree", label: "BOM Tree", content: (
      <Section title="Multi-Level BOM Tree">
        <BomTree data={data} productId={bom.productId} depth={0} />
      </Section>
    )},
    { key: "cogs", label: "Forecasted COGS", content: (
      <Section title="Forecasted COGS & HPP">
        <InfoRow label="COGS material per unit" value={formatRupiah(forecastedCogs(bom, data.materials))} />
        <InfoRow label="HPP material (exploded)" value={formatRupiah(productHpp(data, bom.productId, 0).materialCost)} />
        <InfoRow label="HPP process" value={formatRupiah(productHpp(data, bom.productId, 0).processCost)} />
        <InfoRow label="HPP overhead" value={formatRupiah(productHpp(data, bom.productId, 0).overheadCost)} />
        <InfoRow label="Pemulihan scrap" value={formatRupiah(productHpp(data, bom.productId, 0).scrapRecovery)} />
        <InfoRow label="HPP total per unit" value={formatRupiah(productHpp(data, bom.productId, 0).totalCost)} />
        <InfoRow label="Raw needs for 10 units" value={explodeBom(data, bom, 10).map((need) => (data.materials.find((m) => m.id === need.materialId)?.name ?? need.materialId) + ": " + need.quantity).join(", ")} />
        <InfoRow label="Product" value={data.products.find((p) => p.id === bom.productId)?.name ?? "-"} />
        <InfoRow label="Version" value={bom.version + (bom.isDefault ? " (default)" : "") + (bom.isPhantom ? " (phantom)" : "")} />
      </Section>
    )},
    { key: "log", label: "Activity Log", content: <p className="text-sm">BOM dibuat pada {bom.createdAt}.</p> }
  ];
  return (
    <div>
      <PageHeader title={bom.name} />
      <Section title="Versi BOM">
        <InfoRow label="Version" value={bom.version} />
        <InfoRow label="Status" value={bom.status} />
        <InfoRow label="Default" value={bom.isDefault ? "Ya" : "Tidak"} />
        <InfoRow label="Phantom" value={bom.isPhantom ? "Ya" : "Tidak"} />
        <InfoRow label="Kunci" value={locked ? "Terkunci (sudah dipakai Work Order)" : "Bisa diedit"} />
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionButton action="newBomVersion" payload={{ bomId: bom.id }} label="Buat Versi Baru" />
          {!bom.isDefault ? <ActionButton action="setDefaultBom" payload={{ bomId: bom.id }} label="Jadikan Default" tone="plain" /> : null}
          {!locked ? <Link href={"/bill-of-materials/" + id + "/edit"} className="rounded bg-slate-600 px-3 py-1.5 text-sm text-white">Edit BOM</Link> : null}
        </div>
        {locked ? <p className="mt-2 text-xs text-slate-500">BOM terkunci karena produknya sudah dipakai Work Order. Perubahan isi harus lewat versi baru.</p> : null}
      </Section>
      <Tabs tabs={tabs} activeKey={tab ?? "materials"} basePath={"/bill-of-materials/" + id} />
    </div>
  );
}
