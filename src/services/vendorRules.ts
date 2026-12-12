// Aturan vendor sesuai temuan menu Vendors: hanya Company Name dan Status wajib.
import type { StoreData, Vendor } from "@/types/models";

// Isian vendor dari form buat atau edit.
export interface VendorInput {
  name: string;
  alias: string;
  status: string;
  picName: string;
  picEmail: string;
  picPhone: string;
  country: string;
  address: string;
  registrationType: string;
  registrationNumber: string;
  taxNumber: string;
}

// Cek isian wajib dan nilai status serta tipe registrasi yang dikenal.
export function validVendor(input: VendorInput): boolean {
  // Nama perusahaan wajib diisi.
  if (!input.name.trim()) return false;
  // Status hanya Active atau Inactive.
  if (input.status !== "Active" && input.status !== "Inactive") return false;
  // Tipe registrasi, bila diisi, salah satu dari tiga pilihan aplikasi asal.
  const knownTypes = ["", "Individual", "Company", "Other"];
  return knownTypes.includes(input.registrationType);
}

// Terapkan isian form ke vendor; email dan telepon utama mengikuti PIC.
export function applyVendor(vendor: Vendor, input: VendorInput): void {
  vendor.name = input.name.trim();
  vendor.alias = input.alias;
  vendor.status = input.status === "Inactive" ? "Inactive" : "Active";
  vendor.picName = input.picName;
  vendor.picEmail = input.picEmail;
  vendor.picPhone = input.picPhone;
  // Kolom lama email dan phone dipertahankan untuk modul lain, diisi dari PIC.
  vendor.email = input.picEmail || vendor.email;
  vendor.phone = input.picPhone || vendor.phone;
  vendor.country = input.country;
  vendor.address = input.address;
  vendor.registrationType = input.registrationType;
  vendor.registrationNumber = input.registrationNumber;
  vendor.taxNumber = input.taxNumber;
}

// Cari vendor untuk diedit; kosong bila tidak ditemukan.
export function findVendor(data: StoreData, vendorId: string): Vendor | undefined {
  return data.vendors.find((item) => item.id === vendorId);
}
