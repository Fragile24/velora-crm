-- CreateEnum
CREATE TYPE "DashboardVisibility" AS ENUM ('ALL_USERS', 'ONLY_ME', 'CUSTOM');

-- CreateEnum
CREATE TYPE "AnalyticsWidgetType" AS ENUM ('KPI', 'CHART', 'TARGET_METER', 'FUNNEL', 'COMPARATOR', 'COHORT', 'QUADRANT');

-- CreateEnum
CREATE TYPE "AnalyticsModule" AS ENUM ('LEADS', 'DEALS', 'CONTACTS', 'ACCOUNTS', 'ACTIVITIES', 'CAMPAIGNS');

-- CreateTable
CREATE TABLE "analytics_dashboards" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "visibility" "DashboardVisibility" NOT NULL DEFAULT 'ALL_USERS',
    "allowed_role_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "starred_by_user_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "default_filters" JSONB,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_dashboards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_widgets" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "dashboard_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "type" "AnalyticsWidgetType" NOT NULL,
    "style" TEXT NOT NULL DEFAULT 'STANDARD',
    "module" "AnalyticsModule" NOT NULL,
    "config" JSONB NOT NULL,
    "col_span" INTEGER NOT NULL DEFAULT 6,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_widgets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "analytics_dashboards_tenant_id_created_at_idx" ON "analytics_dashboards"("tenant_id", "created_at");

-- CreateIndex
CREATE INDEX "analytics_dashboards_tenant_id_is_system_idx" ON "analytics_dashboards"("tenant_id", "is_system");

-- CreateIndex
CREATE UNIQUE INDEX "analytics_dashboards_tenant_id_slug_key" ON "analytics_dashboards"("tenant_id", "slug");

-- CreateIndex
CREATE INDEX "analytics_widgets_tenant_id_dashboard_id_position_idx" ON "analytics_widgets"("tenant_id", "dashboard_id", "position");

-- AddForeignKey
ALTER TABLE "analytics_dashboards" ADD CONSTRAINT "analytics_dashboards_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_dashboards" ADD CONSTRAINT "analytics_dashboards_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_widgets" ADD CONSTRAINT "analytics_widgets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_widgets" ADD CONSTRAINT "analytics_widgets_dashboard_id_fkey" FOREIGN KEY ("dashboard_id") REFERENCES "analytics_dashboards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-Level Security (RLS) for analytics_dashboards
ALTER TABLE "analytics_dashboards" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "analytics_dashboards" FORCE ROW LEVEL SECURITY;
CREATE POLICY "analytics_dashboards_tenant_isolation" ON "analytics_dashboards"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Row-Level Security (RLS) for analytics_widgets
ALTER TABLE "analytics_widgets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "analytics_widgets" FORCE ROW LEVEL SECURITY;
CREATE POLICY "analytics_widgets_tenant_isolation" ON "analytics_widgets"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "analytics_dashboards" TO velora_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "analytics_widgets" TO velora_app;
  END IF;
END
$$;

-- Backfill analytics permissions on existing system roles
ALTER TABLE "organization_roles" NO FORCE ROW LEVEL SECURITY;
UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'analytics:read')
WHERE "is_system" = true
  AND "base_role" IN ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')
  AND NOT ('analytics:read' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'analytics:manage')
WHERE "is_system" = true
  AND "base_role" IN ('OWNER', 'ADMIN', 'MEMBER')
  AND NOT ('analytics:manage' = ANY("permissions"));
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
