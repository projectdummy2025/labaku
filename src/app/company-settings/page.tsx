// Pengaturan perusahaan, bank, pajak, dan dokumen.
import { EntityForm } from "@/components/EntityForm";
import { InfoRow, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman company settings.
export default async function CompanySettingsPage() {
  const data = await readStore();
  const company = data.company;
  return (
    <div>
      <PageHeader title="Company Settings" />
      <Section title="Company Profile">
        <InfoRow label="Company Name" value={company.companyName} />
        <InfoRow label="Address" value={company.address} />
        <InfoRow label="Email" value={company.email} />
        <InfoRow label="Phone" value={company.phone} />
      </Section>
      <Section title="Bank Accounts">
        <InfoRow label="Bank" value={company.bankName} />
        <InfoRow label="Account" value={company.bankAccount} />
        <InfoRow label="Holder" value={company.bankHolder} />
      </Section>
      <Section title="Tax Settings">
        <InfoRow label="NPWP" value={company.taxNumber} />
        <InfoRow label="Tax Rate" value={company.taxRatePercent + "%"} />
      </Section>
      <Section title="Document Settings">
        <InfoRow label="Invoice Terms" value={company.invoiceTerms} />
        <InfoRow label="Quote Terms" value={company.quoteTerms} />
        <InfoRow label="PO Terms" value={company.purchaseTerms} />
      </Section>
      <EntityForm action="updateCompany" redirectTo="/company-settings" submitLabel="Save Settings" fields={[
        { name: "companyName", label: "Company Name", kind: "text", defaultValue: company.companyName },
        { name: "email", label: "Email", kind: "text", defaultValue: company.email },
        { name: "phone", label: "Phone", kind: "text", defaultValue: company.phone },
        { name: "address", label: "Address", kind: "textarea", defaultValue: company.address },
        { name: "taxNumber", label: "NPWP", kind: "text", defaultValue: company.taxNumber },
        { name: "taxRatePercent", label: "Tax Rate %", kind: "number", defaultValue: String(company.taxRatePercent) },
        { name: "bankName", label: "Bank Name", kind: "text", defaultValue: company.bankName },
        { name: "bankAccount", label: "Bank Account", kind: "text", defaultValue: company.bankAccount },
        { name: "bankHolder", label: "Bank Holder", kind: "text", defaultValue: company.bankHolder }
      ]} />
    </div>
  );
}
