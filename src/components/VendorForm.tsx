// Form vendor bersama untuk buat dan edit, tiga bagian sesuai temuan.
import { EntityForm, type FormField } from "@/components/EntityForm";
import type { Vendor } from "@/types/models";

// Daftar field form vendor; nilai awal terisi saat edit.
function vendorFields(vendor?: Vendor): FormField[] {
  const fields: FormField[] = [];
  // Id hanya pada edit, mengikuti pola form edit lain di repo.
  if (vendor) fields.push({ name: "id", label: "Vendor ID", kind: "text", defaultValue: vendor.id });
  fields.push(
    { name: "name", label: "Company Name", kind: "text", required: true, defaultValue: vendor?.name ?? "" },
    { name: "alias", label: "Alias", kind: "text", defaultValue: vendor?.alias ?? "" },
    { name: "status", label: "Status", kind: "select", required: true, defaultValue: vendor?.status ?? "Active", options: [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }] },
    { name: "picName", label: "PIC Name", kind: "text", defaultValue: vendor?.picName ?? "" },
    { name: "picEmail", label: "PIC Email", kind: "text", defaultValue: vendor?.picEmail ?? "" },
    { name: "picPhone", label: "PIC Phone Number (+62)", kind: "text", defaultValue: vendor?.picPhone ?? "" },
    { name: "address", label: "Address", kind: "textarea", defaultValue: vendor?.address ?? "" },
    { name: "country", label: "Country", kind: "text", defaultValue: vendor?.country ?? "Indonesia" },
    { name: "registrationType", label: "Registration Type", kind: "select", defaultValue: vendor?.registrationType ?? "", options: [{ value: "Individual", label: "Individual" }, { value: "Company", label: "Company" }, { value: "Other", label: "Other" }] },
    { name: "registrationNumber", label: "Registration Number (NIB)", kind: "text", defaultValue: vendor?.registrationNumber ?? "" },
    { name: "taxNumber", label: "Tax Identification Number (NPWP)", kind: "text", defaultValue: vendor?.taxNumber ?? "" }
  );
  return fields;
}

// Render form vendor buat atau edit.
export function VendorForm({ vendor }: { vendor?: Vendor }) {
  const action = vendor ? "updateVendor" : "createVendor";
  const redirectTo = vendor ? "/vendors/" + vendor.id : "/vendors";
  const submitLabel = vendor ? "Save Changes" : "Save";
  return <EntityForm action={action} redirectTo={redirectTo} submitLabel={submitLabel} fields={vendorFields(vendor)} />;
}
