-- CreateEnum
CREATE TYPE "BillingProvider" AS ENUM ('STRIPE', 'MOMO', 'BANK');

-- CreateEnum
CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "BillingPaymentStatus" AS ENUM ('PENDING', 'AWAITING_REVIEW', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BillingSubscriptionStatus" AS ENUM ('ACTIVE', 'PAST_DUE', 'CANCELED');

-- CreateTable
CREATE TABLE "billing_subscriptions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "plan" "TenantPlan" NOT NULL DEFAULT 'FREE',
    "status" "BillingSubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "provider" "BillingProvider",
    "interval" "BillingInterval",
    "current_period_start" TIMESTAMP(3),
    "current_period_end" TIMESTAMP(3),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "stripe_customer_id" TEXT,
    "stripe_subscription_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_payments" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "provider" "BillingProvider" NOT NULL,
    "status" "BillingPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "plan" "TenantPlan" NOT NULL,
    "interval" "BillingInterval" NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "description" TEXT,
    "provider_ref" TEXT,
    "provider_request_id" TEXT,
    "checkout_url" TEXT,
    "paid_at" TIMESTAMP(3),
    "period_end" TIMESTAMP(3),
    "created_by_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_events" (
    "id" TEXT NOT NULL,
    "provider" "BillingProvider" NOT NULL,
    "event_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "tenant_id" TEXT,
    "payload" JSONB NOT NULL,
    "error" TEXT,
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "billing_subscriptions_tenant_id_key" ON "billing_subscriptions"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_subscriptions_stripe_subscription_id_key" ON "billing_subscriptions"("stripe_subscription_id");

-- CreateIndex
CREATE INDEX "billing_subscriptions_tenant_id_status_idx" ON "billing_subscriptions"("tenant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "billing_payments_reference_key" ON "billing_payments"("reference");

-- CreateIndex
CREATE INDEX "billing_payments_tenant_id_created_at_idx" ON "billing_payments"("tenant_id", "created_at");

-- CreateIndex
CREATE INDEX "billing_payments_tenant_id_status_idx" ON "billing_payments"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "billing_payments_provider_provider_ref_idx" ON "billing_payments"("provider", "provider_ref");

-- CreateIndex
CREATE UNIQUE INDEX "billing_events_provider_event_id_key" ON "billing_events"("provider", "event_id");

-- CreateIndex
CREATE INDEX "billing_events_created_at_idx" ON "billing_events"("created_at");

-- AddForeignKey
ALTER TABLE "billing_subscriptions" ADD CONSTRAINT "billing_subscriptions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-Level Security (RLS) for tenant-scoped billing tables
ALTER TABLE "billing_subscriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "billing_subscriptions" FORCE ROW LEVEL SECURITY;
CREATE POLICY "billing_subscriptions_tenant_isolation" ON "billing_subscriptions"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "billing_payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "billing_payments" FORCE ROW LEVEL SECURITY;
CREATE POLICY "billing_payments_tenant_isolation" ON "billing_payments"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "billing_subscriptions" TO velora_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "billing_payments" TO velora_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "billing_events" TO velora_app;
  END IF;
END
$$;

-- Backfill billing permissions for existing owner/admin roles
ALTER TABLE "organization_roles" NO FORCE ROW LEVEL SECURITY;
UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'billing:read')
WHERE "is_system" = true
  AND "base_role" IN ('OWNER', 'ADMIN')
  AND NOT ('billing:read' = ANY("permissions"));

UPDATE "organization_roles"
SET "permissions" = array_append("permissions", 'billing:manage')
WHERE "is_system" = true
  AND "base_role" IN ('OWNER', 'ADMIN')
  AND NOT ('billing:manage' = ANY("permissions"));
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
