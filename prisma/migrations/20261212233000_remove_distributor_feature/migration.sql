ALTER TABLE "Inquiry" DROP CONSTRAINT IF EXISTS "Inquiry_distributorId_fkey";
DROP INDEX IF EXISTS "Inquiry_distributorId_idx";
ALTER TABLE "Inquiry" DROP COLUMN IF EXISTS "distributorId";
ALTER TABLE "Inquiry" DROP COLUMN IF EXISTS "assignedAt";

DROP TABLE IF EXISTS "Order";
DROP TABLE IF EXISTS "DistributorApplication";
DROP TABLE IF EXISTS "Distributor";
