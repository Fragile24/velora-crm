-- AlterTable
ALTER TABLE "users" ADD COLUMN "onboarding_completed_at" TIMESTAMP(3);

-- Existing accounts should not be sent through first-run onboarding.
UPDATE "users"
SET "onboarding_completed_at" = "created_at"
WHERE "onboarding_completed_at" IS NULL;
