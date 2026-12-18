ALTER TABLE "deals" ALTER COLUMN "value_cents" TYPE BIGINT USING "value_cents"::BIGINT;

ALTER TABLE "activities" DROP CONSTRAINT IF EXISTS "activities_contact_id_fkey";
ALTER TABLE "activities" ADD CONSTRAINT "activities_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "activities" DROP CONSTRAINT IF EXISTS "activities_deal_id_fkey";
ALTER TABLE "activities" ADD CONSTRAINT "activities_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
