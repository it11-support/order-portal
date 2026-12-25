BEGIN;

-- CreateTable
CREATE TABLE "favorite_products" (
    "userId" INTEGER NOT NULL,
    "productId" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_products_pkey"
        PRIMARY KEY ("userId", "productId")
);

-- CreateIndex
CREATE INDEX "favorite_products_productId_idx"
    ON "favorite_products"("productId");

-- AddForeignKey
ALTER TABLE "favorite_products"
    ADD CONSTRAINT "favorite_products_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_products"
    ADD CONSTRAINT "favorite_products_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "products"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;