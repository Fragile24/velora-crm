-- CreateTable
CREATE TABLE "lead_campaign_links" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "campaign_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_campaign_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_deal_links" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "deal_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_deal_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lead_campaign_links_tenant_id_lead_id_created_at_idx" ON "lead_campaign_links"("tenant_id", "lead_id", "created_at");

-- CreateIndex
CREATE INDEX "lead_campaign_links_tenant_id_campaign_id_created_at_idx" ON "lead_campaign_links"("tenant_id", "campaign_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "lead_campaign_links_tenant_id_lead_id_campaign_id_key" ON "lead_campaign_links"("tenant_id", "lead_id", "campaign_id");

-- CreateIndex
CREATE INDEX "lead_deal_links_tenant_id_lead_id_created_at_idx" ON "lead_deal_links"("tenant_id", "lead_id", "created_at");

-- CreateIndex
CREATE INDEX "lead_deal_links_tenant_id_deal_id_created_at_idx" ON "lead_deal_links"("tenant_id", "deal_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "lead_deal_links_tenant_id_lead_id_deal_id_key" ON "lead_deal_links"("tenant_id", "lead_id", "deal_id");

-- AddForeignKey
ALTER TABLE "lead_campaign_links" ADD CONSTRAINT "lead_campaign_links_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_campaign_links" ADD CONSTRAINT "lead_campaign_links_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_campaign_links" ADD CONSTRAINT "lead_campaign_links_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_deal_links" ADD CONSTRAINT "lead_deal_links_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_deal_links" ADD CONSTRAINT "lead_deal_links_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_deal_links" ADD CONSTRAINT "lead_deal_links_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row-Level Security (RLS)
ALTER TABLE "lead_campaign_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lead_campaign_links" FORCE ROW LEVEL SECURITY;
CREATE POLICY "lead_campaign_links_tenant_isolation" ON "lead_campaign_links"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "lead_deal_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lead_deal_links" FORCE ROW LEVEL SECURITY;
CREATE POLICY "lead_deal_links_tenant_isolation" ON "lead_deal_links"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Runtime role grants
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "lead_campaign_links" TO velora_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "lead_deal_links" TO velora_app;
  END IF;
END
$$;
