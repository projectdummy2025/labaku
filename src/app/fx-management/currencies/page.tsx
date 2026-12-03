// FX management: currency dan exchange rate.
import { EntityForm } from "@/components/EntityForm";
import { ListTable, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman FX management.
export default async function FxPage() {
  const data = await readStore();
  return (
    <div>
      <PageHeader title="FX Management" />
      <Section title="Currency (base IDR)">
        <ListTable headers={["Currency Code", "Currency Name", "Active"]} rows={data.currencies.map((c) => ({ id: c.id, cells: [c.code, c.name, c.active ? "Yes" : "No"] }))} />
        <div className="mt-4">
          <EntityForm action="createCurrency" redirectTo="/fx-management/currencies" submitLabel="Add Currency" fields={[
            { name: "code", label: "Currency Code", kind: "text", required: true },
            { name: "name", label: "Currency Name", kind: "text", required: true }
          ]} />
        </div>
      </Section>
      <Section title="Exchange Rate">
        <ListTable headers={["From", "To", "Rate", "Effective Date"]} rows={data.exchangeRates.map((fx) => ({ id: fx.id, cells: [fx.fromCode, fx.toCode, fx.rate, fx.effectiveDate] }))} />
        <div className="mt-4">
          <EntityForm action="createExchangeRate" redirectTo="/fx-management/currencies" submitLabel="Add Rate" fields={[
            { name: "fromCode", label: "From", kind: "text", required: true },
            { name: "toCode", label: "To", kind: "text", required: true },
            { name: "rate", label: "Rate", kind: "number", required: true },
            { name: "effectiveDate", label: "Effective Date", kind: "date" }
          ]} />
        </div>
      </Section>
    </div>
  );
}
