// Test aturan vendor dan alur status material request.
import assert from "node:assert/strict";
import test from "node:test";
import { advanceRequest, cancelRequest, startPreparation } from "./requestFlow";
import { buildSeedData } from "./seedData";
import { applyVendor, validVendor, type VendorInput } from "./vendorRules";
import { deleteEntity } from "./workflow";

// Isian vendor lengkap untuk pengujian.
function vendorInput(): VendorInput {
  return {
    name: "PT Uji Vendor", alias: "Uji Vendor", status: "Active",
    picName: "PIC Uji", picEmail: "pic@uji.example", picPhone: "+6281200000000",
    country: "Indonesia", address: "Jl. Uji No. 1", registrationType: "Company",
    registrationNumber: "NIB-UJI", taxNumber: "NPWP-UJI"
  };
}

test("Vendor hanya mewajibkan Company Name dan Status", () => {
  const input = vendorInput();
  assert.equal(validVendor(input), true);
  // Field lain boleh kosong semua.
  assert.equal(validVendor({ ...input, alias: "", picName: "", registrationType: "", registrationNumber: "", taxNumber: "" }), true);
  assert.equal(validVendor({ ...input, name: "  " }), false);
  assert.equal(validVendor({ ...input, status: "Pending" }), false);
  assert.equal(validVendor({ ...input, registrationType: "PT" }), false);
});

test("Edit vendor menerapkan alias, PIC, dan status Inactive", () => {
  const data = buildSeedData();
  const vendor = data.vendors[0];
  applyVendor(vendor, { ...vendorInput(), status: "Inactive" });
  assert.equal(vendor.alias, "Uji Vendor");
  assert.equal(vendor.picName, "PIC Uji");
  assert.equal(vendor.status, "Inactive");
  // Email dan telepon utama mengikuti PIC untuk modul lain.
  assert.equal(vendor.email, "pic@uji.example");
  assert.equal(vendor.phone, "+6281200000000");
});

test("Hapus vendor ditolak bila dirujuk, berhasil bila tidak", () => {
  const data = buildSeedData();
  assert.equal(deleteEntity(data, "vendors", "ven-1"), false);
  data.vendors.push({ id: "ven-uji", name: "Vendor Bebas", alias: "", picName: "", picEmail: "", picPhone: "", email: "", phone: "", country: "", address: "", registrationType: "", registrationNumber: "", taxNumber: "", status: "Active" });
  assert.equal(deleteEntity(data, "vendors", "ven-uji"), true);
});

test("Material Request New Request ke Preparing ke Transferring ke Completed", () => {
  const data = buildSeedData();
  const request = data.materialRequests[0];
  assert.equal(request.status, "New Request");
  assert.equal(startPreparation(data, request.id), true);
  assert.equal(request.status, "Preparing");
  // Persiapan ulang dan pembatalan tidak lagi sah sesudah New Request.
  assert.equal(startPreparation(data, request.id), false);
  assert.equal(cancelRequest(data, request.id), false);
  assert.equal(advanceRequest(data, request.id), true);
  assert.equal(request.status, "Transferring");
  assert.equal(advanceRequest(data, request.id), true);
  assert.equal(request.status, "Completed");
  // Penyelesaian mengisi Fulfillable sama dengan Requested, Shortage nol.
  for (const line of request.lines) {
    assert.equal(line.fulfillableQty, line.requestedQty);
    assert.equal(line.shortageQty, 0);
    assert.equal(line.status, "Completed");
  }
  // Linimasa Logs mencatat tiap perubahan status.
  assert.ok(request.logs.some((log) => log.includes("Preparing")));
  assert.ok(request.logs.some((log) => log.includes("Completed")));
});

test("Cancel Request hanya dari New Request, baris tetap Not Started", () => {
  const data = buildSeedData();
  const request = data.materialRequests[0];
  assert.equal(cancelRequest(data, request.id), true);
  assert.equal(request.status, "Cancelled");
  assert.ok(request.lines.every((line) => line.status === "Not Started"));
  assert.equal(startPreparation(data, request.id), false);
  assert.equal(advanceRequest(data, request.id), false);
});

test("Persiapan menghitung shortage terhadap stok tersedia sesudah reservasi", () => {
  const data = buildSeedData();
  // Fisik kayu 500, direservasi 400, tersedia 100 dari kebutuhan 168.
  data.stockReservations = [{ id: "res-1", warehouseId: "wh-1", itemType: "Material", itemId: "mat-1", quantity: 400, status: "Reserved", createdAt: "2026-12-04" }];
  const request = data.materialRequests[0];
  assert.equal(startPreparation(data, request.id), true);
  assert.equal(request.lines[0].fulfillableQty, 100);
  assert.equal(request.lines[0].shortageQty, 68);
});
