-- Non-superuser runtime role for PostgreSQL Row-Level Security (RLS).
-- Superusers (like `postgres`) bypass RLS by default, so the NestJS API
-- connects as `velora_app` (NOBYPASSRLS) while Prisma migrations run as `postgres`.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    CREATE ROLE velora_app LOGIN PASSWORD 'velora_app_pass' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT CONNECT ON DATABASE velora_crm TO velora_app;
GRANT USAGE ON SCHEMA public TO velora_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO velora_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO velora_app;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO velora_app;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO velora_app;
