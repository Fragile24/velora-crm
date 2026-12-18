-- CreateEnum
CREATE TYPE "HistoryEntityType" AS ENUM ('LEAD', 'ACCOUNT', 'CONTACT', 'DEAL', 'CAMPAIGN', 'ACTIVITY');

-- CreateEnum
CREATE TYPE "HistoryAction" AS ENUM ('CREATED', 'UPDATED', 'DELETED');

-- CreateTable
CREATE TABLE "record_history" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "entity_type" "HistoryEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" "HistoryAction" NOT NULL,
    "actor_id" TEXT,
    "actor_name" TEXT,
    "actor_email" TEXT,
    "changes" JSONB NOT NULL,
    "is_bulk" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "record_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "record_history_tenant_id_entity_type_entity_id_created_at_idx" ON "record_history"("tenant_id", "entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "record_history_tenant_id_created_at_idx" ON "record_history"("tenant_id", "created_at");

-- AddForeignKey
ALTER TABLE "record_history" ADD CONSTRAINT "record_history_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-Level Security (RLS) for record history
ALTER TABLE "record_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "record_history" FORCE ROW LEVEL SECURITY;
CREATE POLICY "record_history_tenant_isolation" ON "record_history"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "record_history" TO velora_app;
  END IF;
END
$$;

-- Backfill history permission on existing roles that already have CRM access
ALTER TABLE "organization_roles" NO FORCE ROW LEVEL SECURITY;
UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'history:read')
WHERE ('leads:read' = ANY("permissions"))
  AND NOT ('history:read' = ANY("permissions"));
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
