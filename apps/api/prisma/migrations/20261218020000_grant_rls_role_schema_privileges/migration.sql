-- Ensure the non-superuser runtime role can use the public schema and any
-- objects created by future migrations. Fresh databases get these grants from
-- docker/postgres/init/01-init-rls-role.sql, but volumes initialized before
-- that script ran (or restored from a dump) may be missing them.
DO $$
DECLARE
  migration_role text := current_user;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT USAGE ON SCHEMA public TO velora_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO velora_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO velora_app;
    EXECUTE format(
      'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO velora_app',
      migration_role
    );
    EXECUTE format(
      'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO velora_app',
      migration_role
    );
  END IF;
END
$$;
