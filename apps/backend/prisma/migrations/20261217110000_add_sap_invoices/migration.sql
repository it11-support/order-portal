BEGIN;

UPDATE "portal_requests"
SET "status" = 'processing'
WHERE "status" = 'delivered';

ALTER TABLE "portal_requests"
ADD COLUMN "invoices" JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMIT;