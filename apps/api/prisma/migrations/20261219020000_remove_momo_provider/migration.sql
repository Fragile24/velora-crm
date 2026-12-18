-- Remove the MoMo payment provider from the billing enum.
BEGIN;
CREATE TYPE "BillingProvider_new" AS ENUM ('STRIPE', 'BANK');

ALTER TABLE "billing_subscriptions"
  ALTER COLUMN "provider" TYPE "BillingProvider_new"
  USING ("provider"::text::"BillingProvider_new");
ALTER TABLE "billing_payments"
  ALTER COLUMN "provider" TYPE "BillingProvider_new"
  USING ("provider"::text::"BillingProvider_new");
ALTER TABLE "billing_events"
  ALTER COLUMN "provider" TYPE "BillingProvider_new"
  USING ("provider"::text::"BillingProvider_new");

ALTER TYPE "BillingProvider" RENAME TO "BillingProvider_old";
ALTER TYPE "BillingProvider_new" RENAME TO "BillingProvider";
DROP TYPE "BillingProvider_old";
COMMIT;
