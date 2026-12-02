// Detail BOM: materials, routing, forecasted COGS, activity log.
import { Tabs } from "@/components/Tabs";
import { InfoRow, ListTable, PageHeader, Section } from "@/components/ui";
import { forecastedCogs, formatRupiah } from "@/services/calculations";
import { explodeBom, findBom, productHpp } from "@/services/multiBom";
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
  const data = readStore();
  const bom = data.billOfMaterials.find((item) => item.id === id);
  if (!bom) return <p>BOM tidak ditemukan.</p>;
  const routing = data.routings.find((item) => item.id === bom.routingId);
  const tabs = [
    { key: "materials", label: "Materials", content: (
      <ListTable headers={["Material", "Quantity", "Unit", "Waste %"]} rows={bom.lines.map((line, index) => ({ id: String(index), cells: [data.materials.find((m) => m.id === line.materialId)?.name ?? line.materialId, line.quantity, line.unit, line.wastePercent] }))} />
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
        <InfoRow label="HPP total per unit" value={formatRupiah(productHpp(data, bom.productId, 0).totalCost)} />
        <InfoRow label="Raw needs for 10 units" value={explodeBom(data, bom, 10).map((need) => (data.materials.find((m) => m.id === need.materialId)?.name ?? need.materialId) + ": " + need.quantity).join(", ")} />
        <InfoRow label="Product" value={data.products.find((p) => p.id === bom.productId)?.name ?? "-"} />
        <InfoRow label="Version" value={bom.version} />
      </Section>
    )},
    { key: "log", label: "Activity Log", content: <p className="text-sm">BOM dibuat pada {bom.createdAt}.</p> }
  ];
  return (
    <div>
      <PageHeader title={bom.name} />
      <Tabs tabs={tabs} activeKey={tab ?? "materials"} basePath={"/bill-of-materials/" + id} />
    </div>
  );
}
