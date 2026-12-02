// Test fondasi: autentikasi, izin, audit, penomoran dokumen.
import assert from "node:assert/strict";
import test from "node:test";
import { canUser, hashPassword, loginUser, logoutUser, sessionUser, verifyPassword } from "./auth";
import { auditTrail, recordAudit } from "./audit";
import { buildSeedData } from "./seedData";
import { nextNumber } from "./store";

test("hash kata sandi bisa diverifikasi dan menolak yang salah", () => {
  const stored = hashPassword("rahasia123");
  assert.equal(verifyPassword("rahasia123", stored), true);
  assert.equal(verifyPassword("salah", stored), false);
  assert.equal(verifyPassword("rahasia123", undefined), false);
});

test("login pengguna demo membuat sesi yang bisa dibaca kembali", () => {
  const data = buildSeedData();
  const token = loginUser(data, "admin@labaku.example", "demo1234");
  assert.ok(token);
  const user = sessionUser(data, token ?? undefined);
  assert.equal(user?.email, "admin@labaku.example");
  logoutUser(data, token ?? undefined);
  assert.equal(sessionUser(data, token ?? undefined), null);
});

test("login gagal untuk kata sandi salah", () => {
  const data = buildSeedData();
  assert.equal(loginUser(data, "admin@labaku.example", "bukan"), null);
});

test("matriks izin membedakan Owner dan Staff Produksi", () => {
  const data = buildSeedData();
  const owner = data.users.find((item) => item.id === "usr-1") ?? null;
  const staff = data.users.find((item) => item.id === "usr-2") ?? null;
  assert.equal(canUser(data, owner, "Administration", "Delete"), true);
  assert.equal(canUser(data, staff, "Manufacturing", "Edit"), true);
  assert.equal(canUser(data, staff, "Administration", "View"), false);
  assert.equal(canUser(data, null, "Sales", "View"), false);
});

test("jejak audit tercatat per dokumen", () => {
  const data = buildSeedData();
  recordAudit(data, "Admin Demo", "WorkOrder", "wo-1", "Complete", "WO-0001 selesai");
  recordAudit(data, "Admin Demo", "Invoice", "inv-1", "VerifyPayment", "INV-0001 Paid");
  const trail = auditTrail(data, "WorkOrder", "wo-1");
  assert.equal(trail?.length, 1);
  assert.equal(trail?.[0].actor, "Admin Demo");
});

test("penomoran dokumen naik tanpa tabrakan", () => {
  const data = buildSeedData();
  const numbers = new Set<string>();
  for (let index = 0; index < 50; index += 1) {
    numbers.add(nextNumber(data, "workOrder", "WO"));
  }
  assert.equal(numbers.size, 50);
});
