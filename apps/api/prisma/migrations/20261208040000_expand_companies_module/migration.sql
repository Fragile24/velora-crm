-- CreateEnum
CREATE TYPE "CompanyType" AS ENUM ('PROSPECT', 'CUSTOMER', 'PARTNER', 'RESELLER', 'VENDOR', 'OTHER');

-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "annual_revenue" DECIMAL(15,2),
ADD COLUMN     "building" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "coordinates" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "fax" TEXT,
ADD COLUMN     "no_of_employees" INTEGER,
ADD COLUMN     "owner_id" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "street" TEXT,
ADD COLUMN     "type" "CompanyType" NOT NULL DEFAULT 'PROSPECT',
ADD COLUMN     "zip_code" TEXT;

-- CreateIndex
CREATE INDEX "companies_tenant_id_owner_id_idx" ON "companies"("tenant_id", "owner_id");

-- CreateIndex
CREATE INDEX "companies_tenant_id_type_idx" ON "companies"("tenant_id", "type");

-- CreateIndex
CREATE INDEX "companies_tenant_id_name_idx" ON "companies"("tenant_id", "name");

-- CreateIndex
CREATE INDEX "companies_tenant_id_industry_idx" ON "companies"("tenant_id", "industry");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- Re-assert Row-Level Security for the expanded Companies table. The policy
-- already exists from the initial migration; recreate it idempotently so this
-- migration is safe on a database created from any history.
-- ============================================================================
ALTER TABLE "companies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "companies" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "companies_tenant_isolation" ON "companies";
CREATE POLICY "companies_tenant_isolation" ON "companies"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "companies" TO velora_app;
  END IF;
END
$$;
