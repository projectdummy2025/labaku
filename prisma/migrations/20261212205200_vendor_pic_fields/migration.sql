-- Kolom alias dan penanggung jawab vendor sesuai temuan menu Vendors.
ALTER TABLE "vendors" ADD COLUMN "alias" TEXT NOT NULL DEFAULT '';
ALTER TABLE "vendors" ADD COLUMN "pic_name" TEXT NOT NULL DEFAULT '';
ALTER TABLE "vendors" ADD COLUMN "pic_email" TEXT NOT NULL DEFAULT '';
ALTER TABLE "vendors" ADD COLUMN "pic_phone" TEXT NOT NULL DEFAULT '';
