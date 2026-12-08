-- CreateEnum
CREATE TYPE "LeadSource" AS ENUM ('ADVERTISEMENT', 'COLD_CALL', 'EMPLOYEE_REFERRAL', 'EXTERNAL_REFERRAL', 'ONLINE_STORE', 'PARTNER', 'PUBLIC_RELATIONS', 'SALES_EMAIL_ALIAS', 'SEMINAR_PARTNER', 'INTERNAL_SEMINAR', 'TRADE_SHOW', 'WEB_DOWNLOAD', 'WEB_RESEARCH', 'CHAT', 'WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'ATTEMPTED_TO_CONTACT', 'CONTACT_IN_FUTURE', 'CONTACTED', 'JUNK_LEAD', 'LOST_LEAD', 'NOT_CONTACTED', 'PRE_QUALIFIED', 'NOT_QUALIFIED');

-- CreateEnum
CREATE TYPE "LeadRating" AS ENUM ('ACQUIRED', 'ACTIVE', 'MARKET_FAILED', 'PROJECT_CANCELLED', 'SHUT_DOWN', 'HOT', 'WARM', 'COLD');

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "owner_id" TEXT,
    "first_name" TEXT,
    "last_name" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "title" TEXT,
    "email" TEXT,
    "secondary_email" TEXT,
    "phone" TEXT,
    "mobile" TEXT,
    "fax" TEXT,
    "website" TEXT,
    "lead_source" "LeadSource",
    "lead_status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "industry" TEXT,
    "no_of_employees" INTEGER,
    "annual_revenue" DECIMAL(15,2),
    "rating" "LeadRating",
    "email_opt_out" BOOLEAN NOT NULL DEFAULT false,
    "skype_id" TEXT,
    "twitter" TEXT,
    "country" TEXT,
    "building" TEXT,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip_code" TEXT,
    "coordinates" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mass_email_logs" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL DEFAULT 'LEAD',
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "recipient_count" INTEGER NOT NULL,
    "skipped_opt_out_count" INTEGER NOT NULL DEFAULT 0,
    "skipped_no_email_count" INTEGER NOT NULL DEFAULT 0,
    "recipient_ids" TEXT[],
    "sent_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mass_email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "leads_tenant_id_created_at_idx" ON "leads"("tenant_id", "created_at");
CREATE INDEX "leads_tenant_id_lead_status_idx" ON "leads"("tenant_id", "lead_status");
CREATE INDEX "leads_tenant_id_lead_source_idx" ON "leads"("tenant_id", "lead_source");
CREATE INDEX "leads_tenant_id_rating_idx" ON "leads"("tenant_id", "rating");
CREATE INDEX "leads_tenant_id_owner_id_idx" ON "leads"("tenant_id", "owner_id");
CREATE INDEX "leads_tenant_id_company_idx" ON "leads"("tenant_id", "company");
CREATE INDEX "leads_tenant_id_email_idx" ON "leads"("tenant_id", "email");
CREATE INDEX "mass_email_logs_tenant_id_created_at_idx" ON "mass_email_logs"("tenant_id", "created_at");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "leads" ADD CONSTRAINT "leads_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "mass_email_logs" ADD CONSTRAINT "mass_email_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "mass_email_logs" ADD CONSTRAINT "mass_email_logs_sent_by_id_fkey" FOREIGN KEY ("sent_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- PostgreSQL Row-Level Security (RLS) for Leads & Mass Email Logs
-- ============================================================================
ALTER TABLE "leads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "leads" FORCE ROW LEVEL SECURITY;
CREATE POLICY "leads_tenant_isolation" ON "leads"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "mass_email_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "mass_email_logs" FORCE ROW LEVEL SECURITY;
CREATE POLICY "mass_email_logs_tenant_isolation" ON "mass_email_logs"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "leads", "mass_email_logs" TO velora_app;
  END IF;
END
$$;
