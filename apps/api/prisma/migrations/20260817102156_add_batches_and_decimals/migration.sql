/*
  Warnings:

  - You are about to alter the column `quantityOnHand` on the `inventory` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.
  - You are about to alter the column `quantityOrdered` on the `purchase_order_lines` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.
  - You are about to alter the column `quantityReceived` on the `purchase_order_lines` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.
  - You are about to alter the column `quantity` on the `sale_lines` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.
  - You are about to alter the column `quantityDelta` on the `stock_movements` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.
  - You are about to alter the column `quantityAfter` on the `stock_movements` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(10,3)`.

*/
-- AlterTable
ALTER TABLE "inventory" ALTER COLUMN "quantityOnHand" SET DEFAULT 0,
ALTER COLUMN "quantityOnHand" SET DATA TYPE DECIMAL(10,3);

-- AlterTable
ALTER TABLE "purchase_order_lines" ALTER COLUMN "quantityOrdered" SET DATA TYPE DECIMAL(10,3),
ALTER COLUMN "quantityReceived" SET DEFAULT 0,
ALTER COLUMN "quantityReceived" SET DATA TYPE DECIMAL(10,3);

-- AlterTable
ALTER TABLE "sale_lines" ALTER COLUMN "quantity" SET DATA TYPE DECIMAL(10,3);

-- AlterTable
ALTER TABLE "stock_movements" ADD COLUMN     "batchId" TEXT,
ADD COLUMN     "saleLineId" TEXT,
ALTER COLUMN "quantityDelta" SET DATA TYPE DECIMAL(10,3),
ALTER COLUMN "quantityAfter" SET DATA TYPE DECIMAL(10,3);

-- CreateTable
CREATE TABLE "product_batches" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" DATE,
    "quantityOnHand" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "purchaseOrderLineId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_batches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_batches_productId_expiryDate_idx" ON "product_batches"("productId", "expiryDate");

-- CreateIndex
CREATE INDEX "stock_movements_saleLineId_idx" ON "stock_movements"("saleLineId");

-- AddForeignKey
ALTER TABLE "product_batches" ADD CONSTRAINT "product_batches_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_batches" ADD CONSTRAINT "product_batches_purchaseOrderLineId_fkey" FOREIGN KEY ("purchaseOrderLineId") REFERENCES "purchase_order_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "product_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_saleLineId_fkey" FOREIGN KEY ("saleLineId") REFERENCES "sale_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
