ALTER TABLE "customer_item_prices"
    ADD COLUMN "vat_group" VARCHAR(20),
    ADD COLUMN "vat_rate" NUMERIC(9,4),
    ADD COLUMN "final_price" NUMERIC(19,6),
    ADD COLUMN "last_invoice_final_price" NUMERIC(19,6);