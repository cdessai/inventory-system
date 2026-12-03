-- AlterTable
ALTER TABLE "products" ADD COLUMN     "hsnCode" TEXT;

-- AlterTable
ALTER TABLE "sale_lines" ADD COLUMN     "cgstAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "sgstAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "sales" ADD COLUMN     "cgstTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "sgstTotal" DECIMAL(10,2) NOT NULL DEFAULT 0;
