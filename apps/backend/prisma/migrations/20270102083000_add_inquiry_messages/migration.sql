BEGIN;

CREATE TABLE "inquiry_messages" (
    "id" BIGSERIAL NOT NULL,
    "inquiry_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inquiry_messages_pkey"
        PRIMARY KEY ("id"),

    CONSTRAINT "inquiry_messages_message_check"
        CHECK (LENGTH(BTRIM("message")) > 0)
);

CREATE INDEX "inquiry_messages_inquiry_id_created_at_idx"
    ON "inquiry_messages" ("inquiry_id", "created_at");

CREATE INDEX "inquiry_messages_user_id_idx"
    ON "inquiry_messages" ("user_id");

ALTER TABLE "inquiry_messages"
    ADD CONSTRAINT "inquiry_messages_inquiry_id_fkey"
    FOREIGN KEY ("inquiry_id")
    REFERENCES "inquiries" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;

COMMIT;