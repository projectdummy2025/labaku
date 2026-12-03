// Test WMS: dokumen transfer, reservasi stok, bin, kartu stok, opname penyesuaian.
import assert from "node:assert/strict";
import test from "node:test";
import { cancelTransfer, changeBalance, createTransfer, inTransitQuantity, receiveTransfer, runOpname, shipTransfer, stockBalance } from "./multiBom";
import { netRequirements } from "./planning";
import { buildSeedData } from "./seedData";
import { availableStock, releaseReservation, reserveStock, stockCard } from "./warehouse";

test("transfer Draft tidak mengubah stok, kirim mengurangi asal, terima menambah tujuan", () => {
  const data = buildSeedData();
  const transfer = createTransfer(data, { fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-1", quantity: 50, notes: "Untuk row body" }, "Admin Demo");
  assert.equal(transfer.status, "Draft");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 500);
  assert.equal(shipTransfer(data, transfer.id, "Admin Demo"), true);
  assert.equal(transfer.status, "In Transit");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 450);
  assert.equal(stockBalance(data, "wh-2", "Material", "mat-1"), 0);
  assert.equal(inTransitQuantity(data, "wh-2", "Material", "mat-1"), 50);
  assert.equal(receiveTransfer(data, transfer.id, 48, "Admin Demo"), true);
  assert.equal(transfer.status, "Received");
  assert.equal(stockBalance(data, "wh-2", "Material", "mat-1"), 48);
  assert.equal(transfer.differenceQuantity, 2);
});

test("pembatalan transfer In Transit mengembalikan stok ke asal", () => {
  const data = buildSeedData();
  const transfer = createTransfer(data, { fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-1", quantity: 30 }, "Admin Demo");
  assert.equal(shipTransfer(data, transfer.id, "Admin Demo"), true);
  assert.equal(cancelTransfer(data, transfer.id, "Admin Demo"), true);
  assert.equal(transfer.status, "Cancelled");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 500);
  assert.equal(inTransitQuantity(data, "wh-2", "Material", "mat-1"), 0);
});

test("kirim transfer gagal bila stok asal kurang", () => {
  const data = buildSeedData();
  const transfer = createTransfer(data, { fromWarehouseId: "wh-3", toWarehouseId: "wh-1", itemType: "Material", itemId: "mat-1", quantity: 10 }, "Admin Demo");
  assert.equal(shipTransfer(data, transfer.id, "Admin Demo"), false);
  assert.equal(transfer.status, "Draft");
});

test("reservasi mengurangi stok tersedia dan memengaruhi kebutuhan bersih", () => {
  const data = buildSeedData();
  // Finishing prd-5 stok fisik 10; reservasi 4 untuk work order lain.
  const reservation = reserveStock(data, { warehouseId: "wh-4", itemType: "Product", itemId: "prd-5", quantity: 4, workOrderId: "wo-lain" }, "Admin Demo");
  assert.ok(reservation);
  assert.equal(stockBalance(data, "wh-4", "Product", "prd-5"), 10);
  assert.equal(availableStock(data, "wh-4", "Product", "prd-5"), 6);
  const needs = netRequirements(data, "prd-6", 20);
  const finishing = needs.find((need) => need.productId === "prd-5");
  assert.equal(finishing?.availableQty, 6);
  assert.equal(finishing?.netQty, 14);
  assert.equal(releaseReservation(data, reservation?.id ?? "", "Admin Demo"), true);
  assert.equal(availableStock(data, "wh-4", "Product", "prd-5"), 10);
});

test("reservasi gagal bila stok tersedia kurang", () => {
  const data = buildSeedData();
  const reservation = reserveStock(data, { warehouseId: "wh-4", itemType: "Product", itemId: "prd-5", quantity: 99 }, "Admin Demo");
  assert.equal(reservation, undefined);
});

test("saldo dan opname bisa per bin", () => {
  const data = buildSeedData();
  changeBalance(data, "wh-1", "Material", "mat-1", 40, "A1");
  changeBalance(data, "wh-1", "Material", "mat-1", 25, "A2");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1", "A1"), 40);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1", "A2"), 25);
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1"), 500);
  runOpname(data, "wh-1", "Material", "mat-1", 35, "Hitung rak A1", "A1");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-1", "A1"), 35);
  const opname = data.stockOpnames[data.stockOpnames.length - 1];
  assert.equal(opname.lines[0].binCode, "A1");
  assert.equal(opname.lines[0].difference, -5);
});

test("opname membuat dokumen mutasi penyesuaian", () => {
  const data = buildSeedData();
  const mutationCount = data.stockMutations.length;
  runOpname(data, "wh-1", "Material", "mat-2", 33, "Selisih hitung");
  assert.equal(stockBalance(data, "wh-1", "Material", "mat-2"), 33);
  assert.equal(data.stockMutations.length, mutationCount + 1);
  const adjustment = data.stockMutations[data.stockMutations.length - 1];
  assert.equal(adjustment.kind, "Adjustment");
  assert.equal(adjustment.quantity, -7);
  assert.ok((adjustment.sourceDocument ?? "").startsWith("OPN"));
});

test("kartu stok mencatat masuk, keluar, penyesuaian, dan saldo berjalan", () => {
  const data = buildSeedData();
  const transfer = createTransfer(data, { fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-1", quantity: 10 }, "Admin Demo");
  shipTransfer(data, transfer.id, "Admin Demo");
  receiveTransfer(data, transfer.id, 10, "Admin Demo");
  runOpname(data, "wh-2", "Material", "mat-1", 8, "Kurang 2");
  const card = stockCard(data, "wh-2", "Material", "mat-1");
  assert.ok(card.length >= 2);
  const lastRow = card[card.length - 1];
  assert.equal(lastRow.balance, 8);
  assert.ok(card.some((row) => row.kind === "Adjustment" && row.outQuantity === 2));
  // Kiriman yang masih dalam perjalanan tampil di kartu gudang tujuan.
  const pending = createTransfer(data, { fromWarehouseId: "wh-1", toWarehouseId: "wh-2", itemType: "Material", itemId: "mat-1", quantity: 5 }, "Admin Demo");
  shipTransfer(data, pending.id, "Admin Demo");
  const updatedCard = stockCard(data, "wh-2", "Material", "mat-1");
  assert.ok(updatedCard.some((row) => row.kind === "In Transit" && row.inQuantity === 5));
});
