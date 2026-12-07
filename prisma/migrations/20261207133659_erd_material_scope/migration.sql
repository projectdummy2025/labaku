-- AlterTable
ALTER TABLE "stock_transactions" ADD COLUMN "action_by" TEXT;
ALTER TABLE "stock_transactions" ADD COLUMN "batch_id" TEXT;
ALTER TABLE "stock_transactions" ADD COLUMN "product_ref" TEXT;
ALTER TABLE "stock_transactions" ADD COLUMN "work_order_ref" TEXT;

-- CreateTable
CREATE TABLE "material_categories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "unit_of_measurements" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "alias" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "batch_attachments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batch_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "stored_name" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "bulk_uploads" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "upload_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT,
    "created_by" TEXT NOT NULL,
    "total_data" INTEGER NOT NULL,
    "data_in_file" INTEGER NOT NULL,
    "data_after_review" INTEGER NOT NULL,
    "imported_data" INTEGER NOT NULL,
    "invalid_data" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "material_stock_opnames" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "source_file" TEXT,
    "opname_by" TEXT NOT NULL,
    "total_data" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "cancel_reason" TEXT,
    "applied_at" TEXT,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "material_stock_opname_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "opname_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "batch_id" TEXT,
    "initial_qty" REAL NOT NULL,
    "before_qty" REAL NOT NULL,
    "counted_qty" REAL NOT NULL,
    "variance" REAL NOT NULL,
    "result" TEXT NOT NULL,
    "reason" TEXT
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ref_type" TEXT NOT NULL,
    "ref_id" TEXT NOT NULL,
    "actor_name" TEXT NOT NULL,
    "actor_email" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_materials" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "stock_qty" REAL NOT NULL,
    "low_stock_threshold" REAL NOT NULL,
    "abc_class" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "category_id" TEXT NOT NULL DEFAULT '',
    "material_type" TEXT NOT NULL DEFAULT 'raw',
    "image_path" TEXT
);
INSERT INTO "new_materials" ("abc_class", "code", "description", "id", "low_stock_threshold", "name", "price", "status", "stock_qty", "unit", "vendor_id") SELECT "abc_class", "code", "description", "id", "low_stock_threshold", "name", "price", "status", "stock_qty", "unit", "vendor_id" FROM "materials";
DROP TABLE "materials";
ALTER TABLE "new_materials" RENAME TO "materials";
CREATE UNIQUE INDEX "materials_code_key" ON "materials"("code");
CREATE INDEX "materials_category_id_idx" ON "materials"("category_id");
CREATE INDEX "materials_status_idx" ON "materials"("status");
CREATE TABLE "new_stock_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "material_id" TEXT NOT NULL,
    "batch_type" TEXT NOT NULL,
    "source_po" TEXT NOT NULL,
    "received_date" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "remaining_qty" REAL NOT NULL,
    "cost_per_unit" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "batch_no" TEXT NOT NULL DEFAULT '',
    "reserved_qty" REAL NOT NULL DEFAULT 0,
    "purchase_date" TEXT NOT NULL DEFAULT '',
    "expiry_date" TEXT,
    "expected_date" TEXT,
    "storage_location" TEXT,
    "vendor_id" TEXT
);
INSERT INTO "new_stock_batches" ("batch_type", "cost_per_unit", "id", "material_id", "quantity", "received_date", "remaining_qty", "source_po", "status") SELECT "batch_type", "cost_per_unit", "id", "material_id", "quantity", "received_date", "remaining_qty", "source_po", "status" FROM "stock_batches";
DROP TABLE "stock_batches";
ALTER TABLE "new_stock_batches" RENAME TO "stock_batches";
CREATE INDEX "stock_batches_material_id_idx" ON "stock_batches"("material_id");
CREATE INDEX "stock_batches_status_idx" ON "stock_batches"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "material_categories_status_idx" ON "material_categories"("status");

-- CreateIndex
CREATE INDEX "batch_attachments_batch_id_idx" ON "batch_attachments"("batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "bulk_uploads_upload_id_key" ON "bulk_uploads"("upload_id");

-- CreateIndex
CREATE UNIQUE INDEX "material_stock_opnames_number_key" ON "material_stock_opnames"("number");

-- CreateIndex
CREATE INDEX "material_stock_opname_items_opname_id_idx" ON "material_stock_opname_items"("opname_id");

-- CreateIndex
CREATE INDEX "activity_logs_ref_type_ref_id_idx" ON "activity_logs"("ref_type", "ref_id");

-- CreateIndex
CREATE INDEX "stock_transactions_batch_id_idx" ON "stock_transactions"("batch_id");

-- CreateIndex
CREATE INDEX "stock_transactions_date_idx" ON "stock_transactions"("date");
