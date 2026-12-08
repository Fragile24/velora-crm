-- AlterTable
ALTER TABLE "contacts" ADD COLUMN     "building" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "coordinates" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "department" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "email_opt_out" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "fax" TEXT,
ADD COLUMN     "mobile" TEXT,
ADD COLUMN     "secondary_email" TEXT,
ADD COLUMN     "skype_id" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "street" TEXT,
ADD COLUMN     "twitter" TEXT,
ADD COLUMN     "website" TEXT,
ADD COLUMN     "zip_code" TEXT;

-- CreateIndex
CREATE INDEX "contacts_tenant_id_owner_id_idx" ON "contacts"("tenant_id", "owner_id");

-- CreateIndex
CREATE INDEX "contacts_tenant_id_status_idx" ON "contacts"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "contacts_tenant_id_last_name_idx" ON "contacts"("tenant_id", "last_name");

-- ============================================================================
-- Re-assert Row-Level Security for the expanded Contacts table. The policy
-- already exists from the initial migration; recreate it idempotently so this
-- migration is safe on a database created from any history.
-- ============================================================================
ALTER TABLE "contacts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contacts" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "contacts_tenant_isolation" ON "contacts";
CREATE POLICY "contacts_tenant_isolation" ON "contacts"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "contacts" TO velora_app;
  END IF;
END
$$;
