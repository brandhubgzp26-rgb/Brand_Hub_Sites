CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Home',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerAddress_userId_isDefault_idx" ON "CustomerAddress"("userId", "isDefault");

ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "CustomerAddress" (
    "id", "userId", "label", "name", "phone", "address", "city", "state", "pincode", "isDefault", "createdAt", "updatedAt"
)
SELECT
    'profile-' || "id", "id", 'Home', "name", "phone", "address", "city", "state", "pincode", true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "User"
WHERE TRIM("address") <> ''
  AND TRIM("city") <> ''
  AND TRIM("state") <> ''
  AND "pincode" ~ '^[0-9]{6}$'
  AND LENGTH(REGEXP_REPLACE("phone", '[^0-9]', '', 'g')) >= 10;
