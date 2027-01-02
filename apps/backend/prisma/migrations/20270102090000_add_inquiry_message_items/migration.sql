BEGIN;

CREATE TABLE "inquiry_message_items" (
    "id" BIGSERIAL NOT NULL,
    "message_id" BIGINT NOT NULL,
    "inquiry_item_id" BIGINT NOT NULL,
    "requested_price" NUMERIC(19,6),
    "offered_price" NUMERIC(19,6),
    "quantity" NUMERIC(19,6),

    CONSTRAINT "inquiry_message_items_pkey"
        PRIMARY KEY ("id"),

    CONSTRAINT "inquiry_message_items_requested_price_check"
        CHECK ("requested_price" >= 0),

    CONSTRAINT "inquiry_message_items_offered_price_check"
        CHECK ("offered_price" >= 0),

    CONSTRAINT "inquiry_message_items_quantity_check"
        CHECK ("quantity" > 0),

    CONSTRAINT "inquiry_message_items_content_check"
        CHECK (
            "requested_price" IS NOT NULL
            OR "offered_price" IS NOT NULL
            OR "quantity" IS NOT NULL
        )
);

CREATE UNIQUE INDEX
    "inquiry_message_items_message_id_inquiry_item_id_key"
    ON "inquiry_message_items" (
        "message_id",
        "inquiry_item_id"
    );

CREATE INDEX "inquiry_message_items_inquiry_item_id_idx"
    ON "inquiry_message_items" ("inquiry_item_id");

ALTER TABLE "inquiry_message_items"
    ADD CONSTRAINT "inquiry_message_items_message_id_fkey"
    FOREIGN KEY ("message_id")
    REFERENCES "inquiry_messages" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;

ALTER TABLE "inquiry_message_items"
    ADD CONSTRAINT "inquiry_message_items_inquiry_item_id_fkey"
    FOREIGN KEY ("inquiry_item_id")
    REFERENCES "inquiry_items" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;

COMMIT;