-- Tenant-safe lookup for incoming bank-transfer webhooks. The transfer memo
-- contains only the payment reference, so the runtime role needs a narrow
-- SECURITY DEFINER resolver that returns nothing beyond the payment/tenant ids.
CREATE OR REPLACE FUNCTION "billing_resolve_payment_reference"(p_reference text)
RETURNS TABLE ("payment_id" text, "tenant_id" text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p."id", p."tenant_id"
  FROM "billing_payments" p
  WHERE p."reference" = p_reference
    AND p."provider" = 'BANK'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION "billing_resolve_payment_reference"(text) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT EXECUTE ON FUNCTION "billing_resolve_payment_reference"(text) TO velora_app;
  END IF;
END
$$;
