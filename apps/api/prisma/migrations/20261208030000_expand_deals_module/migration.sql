-- AlterTable
ALTER TABLE "deals" ADD COLUMN     "description" TEXT;

-- CreateIndex
CREATE INDEX "deals_tenant_id_owner_id_idx" ON "deals"("tenant_id", "owner_id");

-- CreateIndex
CREATE INDEX "deals_tenant_id_expected_close_at_idx" ON "deals"("tenant_id", "expected_close_at");

-- ============================================================================
-- Re-assert Row-Level Security for the expanded Deals table. The policy
-- already exists from the initial migration; recreate it idempotently so this
-- migration is safe on a database created from any history.
-- ============================================================================
ALTER TABLE "deals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "deals" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deals_tenant_isolation" ON "deals";
CREATE POLICY "deals_tenant_isolation" ON "deals"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "deals" TO velora_app;
  END IF;
END
$$;
