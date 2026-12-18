-- CreateEnum
CREATE TYPE "NoteEntityType" AS ENUM ('LEAD', 'ACCOUNT', 'CONTACT', 'DEAL', 'CAMPAIGN', 'ACTIVITY');

-- CreateTable
CREATE TABLE "notes" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "entity_type" "NoteEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "body_html" TEXT NOT NULL,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notes_tenant_id_entity_type_entity_id_created_at_idx" ON "notes"("tenant_id", "entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "notes_tenant_id_created_at_idx" ON "notes"("tenant_id", "created_at");

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row-Level Security (RLS) for notes
ALTER TABLE "notes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notes" FORCE ROW LEVEL SECURITY;
CREATE POLICY "notes_tenant_isolation" ON "notes"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notes" TO velora_app;
  END IF;
END
$$;

-- Backfill notes permissions on existing roles that already have CRM access
ALTER TABLE "organization_roles" NO FORCE ROW LEVEL SECURITY;
UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'notes:read')
WHERE ('leads:read' = ANY("permissions"))
  AND NOT ('notes:read' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'notes:create')
WHERE ('leads:create' = ANY("permissions"))
  AND NOT ('notes:create' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'notes:update')
WHERE ('leads:update' = ANY("permissions"))
  AND NOT ('notes:update' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'notes:delete')
WHERE ('leads:delete' = ANY("permissions"))
  AND NOT ('notes:delete' = ANY("permissions"));
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
