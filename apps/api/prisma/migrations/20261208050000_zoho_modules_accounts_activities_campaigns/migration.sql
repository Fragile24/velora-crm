-- ============================================================================
-- Zoho-style modules: Companies -> Accounts, expanded Activities, Campaigns
-- ============================================================================

-- 1. Companies become Accounts (data-preserving rename)
ALTER TYPE "CompanyType" RENAME TO "AccountType";
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'ANALYST';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'COMPETITOR';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'DISTRIBUTOR';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'INTEGRATOR';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'INVESTOR';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'PRESS';

ALTER TABLE "companies" RENAME TO "accounts";
ALTER TABLE "accounts" RENAME CONSTRAINT "companies_pkey" TO "accounts_pkey";
ALTER TABLE "accounts" RENAME CONSTRAINT "companies_tenant_id_fkey" TO "accounts_tenant_id_fkey";
ALTER TABLE "accounts" RENAME CONSTRAINT "companies_owner_id_fkey" TO "accounts_owner_id_fkey";
ALTER INDEX "companies_tenant_id_domain_key" RENAME TO "accounts_tenant_id_domain_key";
ALTER INDEX "companies_tenant_id_created_at_idx" RENAME TO "accounts_tenant_id_created_at_idx";
ALTER INDEX "companies_tenant_id_owner_id_idx" RENAME TO "accounts_tenant_id_owner_id_idx";
ALTER INDEX "companies_tenant_id_type_idx" RENAME TO "accounts_tenant_id_type_idx";
ALTER INDEX "companies_tenant_id_name_idx" RENAME TO "accounts_tenant_id_name_idx";
ALTER INDEX "companies_tenant_id_industry_idx" RENAME TO "accounts_tenant_id_industry_idx";

ALTER TABLE "contacts" RENAME COLUMN "company_id" TO "account_id";
ALTER TABLE "contacts" RENAME CONSTRAINT "contacts_company_id_fkey" TO "contacts_account_id_fkey";
ALTER INDEX "contacts_tenant_id_company_id_idx" RENAME TO "contacts_tenant_id_account_id_idx";

ALTER TABLE "deals" RENAME COLUMN "company_id" TO "account_id";
ALTER TABLE "deals" RENAME CONSTRAINT "deals_company_id_fkey" TO "deals_account_id_fkey";
ALTER INDEX "deals_tenant_id_company_id_idx" RENAME TO "deals_tenant_id_account_id_idx";

-- 2. Expand Activities for Tasks, Meetings, and Calls
CREATE TYPE "ActivityPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');
CREATE TYPE "ActivityStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'WAITING', 'DEFERRED', 'CANCELLED');
CREATE TYPE "CallDirection" AS ENUM ('INBOUND', 'OUTBOUND');

ALTER TABLE "activities" RENAME COLUMN "author_id" TO "owner_id";
ALTER TABLE "activities" DROP CONSTRAINT "activities_author_id_fkey";

ALTER TABLE "activities"
  ADD COLUMN "account_id" TEXT,
  ADD COLUMN "priority" "ActivityPriority" NOT NULL DEFAULT 'NORMAL',
  ADD COLUMN "status" "ActivityStatus" NOT NULL DEFAULT 'NOT_STARTED',
  ADD COLUMN "location" TEXT,
  ADD COLUMN "start_at" TIMESTAMP(3),
  ADD COLUMN "end_at" TIMESTAMP(3),
  ADD COLUMN "duration_minutes" INTEGER,
  ADD COLUMN "call_direction" "CallDirection",
  ADD COLUMN "call_result" TEXT;

ALTER TABLE "activities" NO FORCE ROW LEVEL SECURITY;
UPDATE "activities" SET "status" = 'COMPLETED' WHERE "completed_at" IS NOT NULL;
ALTER TABLE "activities" FORCE ROW LEVEL SECURITY;

ALTER TABLE "activities" ADD CONSTRAINT "activities_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "activities" ADD CONSTRAINT "activities_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "activities_tenant_id_type_due_at_idx" ON "activities"("tenant_id", "type", "due_at");
CREATE INDEX "activities_tenant_id_account_id_idx" ON "activities"("tenant_id", "account_id");
CREATE INDEX "activities_tenant_id_owner_id_idx" ON "activities"("tenant_id", "owner_id");
CREATE INDEX "activities_tenant_id_start_at_idx" ON "activities"("tenant_id", "start_at");

-- 3. Campaigns
CREATE TYPE "CampaignType" AS ENUM ('EMAIL', 'SOCIAL', 'WEBINAR', 'EVENT', 'DIRECT_MAIL', 'TELEMARKETING', 'OTHER');
CREATE TYPE "CampaignStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

CREATE TABLE "campaigns" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "owner_id" TEXT,
    "name" TEXT NOT NULL,
    "type" "CampaignType" NOT NULL DEFAULT 'EMAIL',
    "status" "CampaignStatus" NOT NULL DEFAULT 'PLANNED',
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "budget" DECIMAL(15,2),
    "expected_revenue" DECIMAL(15,2),
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "campaigns_tenant_id_created_at_idx" ON "campaigns"("tenant_id", "created_at");
CREATE INDEX "campaigns_tenant_id_status_idx" ON "campaigns"("tenant_id", "status");
CREATE INDEX "campaigns_tenant_id_type_idx" ON "campaigns"("tenant_id", "type");
CREATE INDEX "campaigns_tenant_id_owner_id_idx" ON "campaigns"("tenant_id", "owner_id");
CREATE INDEX "campaigns_tenant_id_name_idx" ON "campaigns"("tenant_id", "name");

ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- Row-Level Security for Accounts, Activities, and Campaigns
-- ============================================================================
ALTER TABLE "accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "accounts" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "companies_tenant_isolation" ON "accounts";
DROP POLICY IF EXISTS "accounts_tenant_isolation" ON "accounts";
CREATE POLICY "accounts_tenant_isolation" ON "accounts"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "activities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "activities" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "activities_tenant_isolation" ON "activities";
CREATE POLICY "activities_tenant_isolation" ON "activities"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "campaigns" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "campaigns" FORCE ROW LEVEL SECURITY;
CREATE POLICY "campaigns_tenant_isolation" ON "campaigns"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "accounts", "activities", "campaigns" TO velora_app;
  END IF;
END
$$;
