-- CreateEnum
CREATE TYPE "DocumentEntityType" AS ENUM ('LEAD', 'ACCOUNT', 'CONTACT', 'DEAL', 'CAMPAIGN', 'ACTIVITY');

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "entity_type" "DocumentEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "uploaded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documents_tenant_id_entity_type_entity_id_created_at_idx" ON "documents"("tenant_id", "entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "documents_tenant_id_created_at_idx" ON "documents"("tenant_id", "created_at");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row-Level Security (RLS) for documents
ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "documents" FORCE ROW LEVEL SECURITY;
CREATE POLICY "documents_tenant_isolation" ON "documents"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "documents" TO velora_app;
  END IF;
END
$$;

-- Backfill documents permissions on existing roles that already have CRM access
ALTER TABLE "organization_roles" NO FORCE ROW LEVEL SECURITY;
UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'documents:read')
WHERE ('leads:read' = ANY("permissions"))
  AND NOT ('documents:read' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'documents:create')
WHERE ('leads:create' = ANY("permissions"))
  AND NOT ('documents:create' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'documents:delete')
WHERE ('leads:delete' = ANY("permissions"))
  AND NOT ('documents:delete' = ANY("permissions"));
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
