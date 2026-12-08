-- ============================================================================
-- Organization Features: Invitations, RBAC Roles, Localization & Audit Logs
-- ============================================================================

-- 1. New Enums
CREATE TYPE "MemberStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED');
CREATE TYPE "AuditTargetType" AS ENUM ('ORGANIZATION', 'MEMBER', 'INVITATION', 'ROLE');

-- 2. Organization Localization & Profile Settings on Tenants
ALTER TABLE "tenants"
  ADD COLUMN "default_locale" TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'UTC',
  ADD COLUMN "default_currency" TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN "date_format" TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
  ADD COLUMN "time_format" TEXT NOT NULL DEFAULT '24h',
  ADD COLUMN "week_starts_on" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "fiscal_year_start_month" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "website" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "industry" TEXT,
  ADD COLUMN "description" TEXT;

-- 3. Personal Language Preference on Users
ALTER TABLE "users"
  ADD COLUMN "preferred_locale" TEXT;

-- 4. Organization Roles (RBAC)
CREATE TABLE "organization_roles" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "base_role" "MemberRole" NOT NULL DEFAULT 'MEMBER',
    "permissions" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_roles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organization_roles_tenant_id_slug_key" ON "organization_roles"("tenant_id", "slug");
CREATE INDEX "organization_roles_tenant_id_idx" ON "organization_roles"("tenant_id");

ALTER TABLE "organization_roles"
  ADD CONSTRAINT "organization_roles_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. Expand Tenant Members with Status, Custom Role, and Directory Metadata
ALTER TABLE "tenant_members"
  ADD COLUMN "status" "MemberStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "organization_role_id" TEXT,
  ADD COLUMN "job_title" TEXT,
  ADD COLUMN "department" TEXT;

CREATE INDEX "tenant_members_tenant_id_status_idx" ON "tenant_members"("tenant_id", "status");
CREATE INDEX "tenant_members_tenant_id_organization_role_id_idx" ON "tenant_members"("tenant_id", "organization_role_id");

ALTER TABLE "tenant_members"
  ADD CONSTRAINT "tenant_members_organization_role_id_fkey"
  FOREIGN KEY ("organization_role_id") REFERENCES "organization_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 6. Organization Invitations
CREATE TABLE "organization_invitations" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'MEMBER',
    "organization_role_id" TEXT,
    "token" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "invited_by_id" TEXT,
    "accepted_by_id" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_invitations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organization_invitations_token_key" ON "organization_invitations"("token");
CREATE INDEX "organization_invitations_tenant_id_status_idx" ON "organization_invitations"("tenant_id", "status");
CREATE INDEX "organization_invitations_tenant_id_email_idx" ON "organization_invitations"("tenant_id", "email");
CREATE INDEX "organization_invitations_tenant_id_created_at_idx" ON "organization_invitations"("tenant_id", "created_at");

ALTER TABLE "organization_invitations"
  ADD CONSTRAINT "organization_invitations_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organization_invitations"
  ADD CONSTRAINT "organization_invitations_organization_role_id_fkey"
  FOREIGN KEY ("organization_role_id") REFERENCES "organization_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organization_invitations"
  ADD CONSTRAINT "organization_invitations_invited_by_id_fkey"
  FOREIGN KEY ("invited_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organization_invitations"
  ADD CONSTRAINT "organization_invitations_accepted_by_id_fkey"
  FOREIGN KEY ("accepted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 7. Organization Audit Logs
CREATE TABLE "organization_audit_logs" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "target_type" "AuditTargetType" NOT NULL,
    "target_id" TEXT,
    "target_label" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "organization_audit_logs_tenant_id_created_at_idx" ON "organization_audit_logs"("tenant_id", "created_at");
CREATE INDEX "organization_audit_logs_tenant_id_action_idx" ON "organization_audit_logs"("tenant_id", "action");

ALTER TABLE "organization_audit_logs"
  ADD CONSTRAINT "organization_audit_logs_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organization_audit_logs"
  ADD CONSTRAINT "organization_audit_logs_actor_id_fkey"
  FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- PostgreSQL Row-Level Security (RLS) Policies & Runtime Role Grants
-- ============================================================================

ALTER TABLE "organization_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization_roles" FORCE ROW LEVEL SECURITY;
CREATE POLICY "organization_roles_tenant_isolation" ON "organization_roles"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

-- Public invitation lookup sets transaction-local `app.current_invite_token` to read
-- strictly the single invitation matching that 256-bit token; all writes require `app.current_tenant_id`.
ALTER TABLE "organization_invitations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization_invitations" FORCE ROW LEVEL SECURITY;
CREATE POLICY "organization_invitations_tenant_isolation" ON "organization_invitations"
  USING (
    "tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), '')
    OR "token" = NULLIF(current_setting('app.current_invite_token', true), '')
  )
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

ALTER TABLE "organization_audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization_audit_logs" FORCE ROW LEVEL SECURITY;
CREATE POLICY "organization_audit_logs_tenant_isolation" ON "organization_audit_logs"
  USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
  WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
      "organization_roles", "organization_invitations", "organization_audit_logs"
    TO velora_app;
  END IF;
END
$$;
