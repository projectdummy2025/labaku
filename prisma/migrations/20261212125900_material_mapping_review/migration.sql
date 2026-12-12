-- Langkah Mapping/Review Bulk Upload dan Stock Opname terverifikasi 2026-12-12.
-- Tabel pemetaan kolom upload ke field sistem.
CREATE TABLE "upload_mappings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ref_type" TEXT NOT NULL,
    "ref_id" TEXT NOT NULL,
    "source_column" TEXT NOT NULL,
    "system_field" TEXT NOT NULL DEFAULT '',
    "match_status" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL DEFAULT '',
    "required" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX "upload_mappings_ref_type_ref_id_idx" ON "upload_mappings"("ref_type", "ref_id");

-- Baris Review Data bulk upload yang bisa diedit dan disimpan sebagai draft.
CREATE TABLE "bulk_upload_rows" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "upload_id" TEXT NOT NULL,
    "row_number" INTEGER NOT NULL,
    "sku" TEXT NOT NULL DEFAULT '',
    "material_name" TEXT NOT NULL DEFAULT '',
    "category_name" TEXT NOT NULL DEFAULT '',
    "abc_class" TEXT NOT NULL DEFAULT '',
    "material_type" TEXT NOT NULL DEFAULT '',
    "unit_name" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT '',
    "stock_risk" REAL NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL DEFAULT '',
    "row_status" TEXT NOT NULL DEFAULT 'need_attention',
    "error_message" TEXT,
    "imported_material_id" TEXT,
    "source_data" TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX "bulk_upload_rows_upload_id_idx" ON "bulk_upload_rows"("upload_id");
CREATE INDEX "bulk_upload_rows_row_status_idx" ON "bulk_upload_rows"("row_status");

-- Field upload dan panel Create New Batch pada baris stock opname material.
ALTER TABLE "material_stock_opname_items" ADD COLUMN "material_sku" TEXT NOT NULL DEFAULT '';
ALTER TABLE "material_stock_opname_items" ADD COLUMN "batch_number" TEXT NOT NULL DEFAULT '';
ALTER TABLE "material_stock_opname_items" ADD COLUMN "create_new_batch" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "purchase_date" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "received_date" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "expiry_date" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "cost_per_unit" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "storage_location" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "vendor_id" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "attachment_name" TEXT;
ALTER TABLE "material_stock_opname_items" ADD COLUMN "source_data" TEXT NOT NULL DEFAULT '{}';
