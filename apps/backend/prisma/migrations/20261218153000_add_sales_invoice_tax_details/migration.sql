ALTER TABLE "sales_invoices"
    ADD COLUMN "price_after_disc" NUMERIC(19,6),
    ADD COLUMN "price_after_vat" NUMERIC(19,6),
    ADD COLUMN "vat_group" VARCHAR(255),
    ADD COLUMN "vat_rate" NUMERIC(19,6),
    ADD COLUMN "vat_amount" NUMERIC(19,6);