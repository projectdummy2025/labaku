-- CreateTable
CREATE TABLE "materials" (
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
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "stock_batches" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "material_id" TEXT NOT NULL,
    "batch_type" TEXT NOT NULL,
    "source_po" TEXT NOT NULL,
    "received_date" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "remaining_qty" REAL NOT NULL,
    "cost_per_unit" INTEGER NOT NULL,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "stock_transactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "material_id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "reference" TEXT NOT NULL,
    "balance_after" REAL NOT NULL,
    "notes" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "vendors" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "registration_type" TEXT NOT NULL,
    "registration_number" TEXT NOT NULL,
    "tax_number" TEXT NOT NULL,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "identifier_type" TEXT NOT NULL,
    "identifier_number" TEXT NOT NULL,
    "screening_status" TEXT NOT NULL,
    "persons" JSONB NOT NULL,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "lead_time_days" INTEGER NOT NULL,
    "minimum_order" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "production_mode" TEXT,
    "product_level" TEXT,
    "description" TEXT NOT NULL,
    "material_note" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "weight" TEXT NOT NULL,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "bill_of_materials" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "routing_id" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "scrap_lines" JSONB,
    "is_default" BOOLEAN,
    "is_phantom" BOOLEAN,
    "status" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "routings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "operations" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "requests_for_quote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "rfq_date" TEXT NOT NULL,
    "expected_delivery_date" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "submission_status" TEXT NOT NULL,
    "processing_status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "quotes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "rfq_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "down_payment_percent" INTEGER NOT NULL,
    "valid_until" TEXT NOT NULL,
    "tax_rate_percent" INTEGER NOT NULL,
    "lines" JSONB NOT NULL,
    "approval_status" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "sales_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "quote_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "purchase_order_number" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "planned_start" TEXT NOT NULL,
    "planned_end" TEXT NOT NULL,
    "actual_start" TEXT NOT NULL,
    "actual_end" TEXT NOT NULL,
    "remarks" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "shipment" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "parent_work_order_id" TEXT,
    "product_id" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "priority" TEXT NOT NULL,
    "planned_date" TEXT NOT NULL,
    "operations" JSONB NOT NULL,
    "materials" JSONB NOT NULL,
    "costing" JSONB NOT NULL,
    "subcontract" JSONB,
    "production_mode" TEXT,
    "status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "material_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "work_order_id" TEXT NOT NULL,
    "requested_by" TEXT NOT NULL,
    "requested_date" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "purchase_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "po_date" TEXT NOT NULL,
    "expected_delivery_date" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "tax_rate_percent" INTEGER NOT NULL,
    "lines" JSONB NOT NULL,
    "receipts" JSONB NOT NULL,
    "po_type" TEXT,
    "sent_item_name" TEXT,
    "sent_quantity" REAL,
    "returned_quantity" REAL,
    "service_cost_per_unit" INTEGER,
    "vendor_status" TEXT,
    "released" BOOLEAN,
    "proof_attachment_id" TEXT,
    "vendor_invoice_number" TEXT,
    "vendor_invoice_amount" INTEGER,
    "notes" TEXT NOT NULL,
    "payment_status" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "issue_date" TEXT NOT NULL,
    "due_date" TEXT NOT NULL,
    "tax_rate_percent" INTEGER NOT NULL,
    "lines" JSONB NOT NULL,
    "payment_status" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "custom_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "rfq_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "requested_name" TEXT NOT NULL,
    "requested_quantity" REAL NOT NULL,
    "specification" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "user_groups" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "permissions" JSONB NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "app_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "group_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "password_hash" TEXT
);

-- CreateTable
CREATE TABLE "session_records" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "expires_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "audit_entries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actor" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "attachment_records" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "stored_name" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "notification_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "recipients" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "notification_rules" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "recipients" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL
);

-- CreateTable
CREATE TABLE "work_centers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "daily_minutes" INTEGER NOT NULL,
    "hourly_rate" REAL
);

-- CreateTable
CREATE TABLE "currencies" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL
);

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "from_code" TEXT NOT NULL,
    "to_code" TEXT NOT NULL,
    "rate" REAL NOT NULL,
    "effective_date" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "company_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company_name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "tax_number" TEXT NOT NULL,
    "tax_rate_percent" INTEGER NOT NULL,
    "bank_name" TEXT NOT NULL,
    "bank_account" TEXT NOT NULL,
    "bank_holder" TEXT NOT NULL,
    "invoice_terms" TEXT NOT NULL,
    "quote_terms" TEXT NOT NULL,
    "purchase_terms" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "warehouses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "kind" TEXT,
    "vendor_id" TEXT,
    "bins" JSONB
);

-- CreateTable
CREATE TABLE "stock_balances" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "warehouse_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "bin_code" TEXT
);

-- CreateTable
CREATE TABLE "stock_mutations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "from_warehouse_id" TEXT NOT NULL,
    "to_warehouse_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "date" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "source_document" TEXT,
    "batch_id" TEXT,
    "bin_code" TEXT,
    "kind" TEXT,
    "transfer_id" TEXT
);

-- CreateTable
CREATE TABLE "transfer_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "from_warehouse_id" TEXT NOT NULL,
    "to_warehouse_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "bin_code" TEXT,
    "to_bin_code" TEXT,
    "shipped_quantity" REAL NOT NULL,
    "received_quantity" REAL NOT NULL,
    "difference_quantity" REAL NOT NULL,
    "status" TEXT NOT NULL,
    "source_document" TEXT,
    "work_order_id" TEXT,
    "purchase_order_id" TEXT,
    "notes" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "logs" JSONB NOT NULL
);

-- CreateTable
CREATE TABLE "stock_reservations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "warehouse_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "bin_code" TEXT,
    "quantity" REAL NOT NULL,
    "work_order_id" TEXT,
    "material_request_id" TEXT,
    "status" TEXT NOT NULL,
    "created_at" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "stock_opnames" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "lines" JSONB NOT NULL,
    "notes" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "reject_records" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source_type" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "good_quantity" REAL NOT NULL,
    "reject_quantity" REAL NOT NULL,
    "reason" TEXT NOT NULL,
    "follow_up" TEXT NOT NULL,
    "cost_impact" INTEGER NOT NULL,
    "date" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "document_counters" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" INTEGER NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "materials_code_key" ON "materials"("code");

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "requests_for_quote_number_key" ON "requests_for_quote"("number");

-- CreateIndex
CREATE UNIQUE INDEX "quotes_number_key" ON "quotes"("number");

-- CreateIndex
CREATE UNIQUE INDEX "sales_orders_number_key" ON "sales_orders"("number");

-- CreateIndex
CREATE UNIQUE INDEX "work_orders_number_key" ON "work_orders"("number");

-- CreateIndex
CREATE UNIQUE INDEX "material_requests_number_key" ON "material_requests"("number");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_orders_number_key" ON "purchase_orders"("number");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_number_key" ON "invoices"("number");

-- CreateIndex
CREATE UNIQUE INDEX "custom_requests_number_key" ON "custom_requests"("number");

-- CreateIndex
CREATE UNIQUE INDEX "app_users_email_key" ON "app_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_records_token_hash_key" ON "session_records"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "currencies_code_key" ON "currencies"("code");

-- CreateIndex
CREATE UNIQUE INDEX "warehouses_code_key" ON "warehouses"("code");

-- CreateIndex
CREATE UNIQUE INDEX "stock_balances_warehouse_id_item_type_item_id_bin_code_key" ON "stock_balances"("warehouse_id", "item_type", "item_id", "bin_code");

-- CreateIndex
CREATE UNIQUE INDEX "stock_mutations_number_key" ON "stock_mutations"("number");

-- CreateIndex
CREATE UNIQUE INDEX "transfer_orders_number_key" ON "transfer_orders"("number");

-- CreateIndex
CREATE UNIQUE INDEX "stock_opnames_number_key" ON "stock_opnames"("number");
