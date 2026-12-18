# Velora CRM

Multi-tenant CRM monorepo built with **Next.js** (React 19, Tailwind CSS, `ui-sdk`), **NestJS**, **Prisma**, **PostgreSQL Row-Level Security (RLS)**, and **Bun**.

## Project Structure

```text
velora-crm/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma           # Multi-tenant CRM schema
│   │   │   └── migrations/             # DDL + PostgreSQL RLS policies
│   │   └── src/
│   │       ├── database/               # PrismaService & TenantDbService (RLS tx wrapper)
│   │       ├── tenancy/                # AsyncLocalStorage context, middleware, global guard
│   │       ├── health/                 # Public health + RLS role verification
│   │       ├── tenants/                # Workspace onboarding & active tenant info
│   │       ├── organization/           # Settings, members, invitations, RBAC roles, audit log
│   │       ├── billing/                # Plans, entitlements, Stripe & bank transfer billing
│   │       ├── platform-admin/         # Platform operations & diagnostics
│   │       ├── leads/                  # Tenant-scoped leads module
│   │       ├── contacts/               # Tenant-scoped contacts module
│   │       ├── accounts/               # Tenant-scoped accounts module
│   │       ├── deals/                  # Tenant-scoped deals module
│   │       ├── activities/             # Tenant-scoped tasks, meetings, and calls
│   │       ├── campaigns/              # Tenant-scoped marketing campaigns module
│   │       ├── notes/                  # Shared entity notes module
│   │       ├── documents/              # Shared entity attachments module
│   │       ├── history/                # Record change timeline module
│   │       └── analytics/              # Dashboards, reports, and KPI engine
│   └── web/                            # Next.js 16 + React 19 + Tailwind CSS + ui-sdk
├── docker/
│   └── postgres/init/                  # Creates non-superuser `velora_app` role for RLS
├── docker-compose.yml
├── bun.lock
└── package.json
```

## Multi-Tenant Row-Level Isolation (PostgreSQL RLS)

Every tenant-scoped table (`tenant_members`, `leads`, `accounts`, `contacts`, `deals`, `activities`, `campaigns`, `notes`, `documents`, `record_history`, `analytics_dashboards`, `analytics_widgets`, `organization_invitations`, `organization_roles`, `organization_audit_logs`, `billing_subscriptions`, `billing_payments`) carries a `tenant_id` column, composite tenant indexes, and fail-closed PostgreSQL Row-Level Security policies:

- **Runtime Role (`DATABASE_URL`):** connects as `velora_app` (`NOSUPERUSER NOBYPASSRLS`) so PostgreSQL physically enforces RLS on every query.
- **Migration Role (`DIRECT_DATABASE_URL`):** connects as `postgres` (table owner) to apply Prisma migrations and RLS policies.
- **Per-Request Scoping:** `TenantContextMiddleware` initializes an `AsyncLocalStorage` store, `TenantGuard` resolves and validates `x-tenant-id` or `x-tenant-slug` headers, and `TenantDbService.withTenant()` runs `SELECT set_config('app.current_tenant_id', $1, true)` inside each transaction (pool-safe `SET LOCAL`).

## Linting & Code Limits

Both `apps/api` (`oxlint`) and `apps/web` (`eslint`) enforce a **1,000-line maximum** per file and per function/component (`max-lines` and `max-lines-per-function`).

## Quick Start (Bun)

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 3. Start PostgreSQL, apply migrations & seed sample workspace

```bash
bun run db:up
bun run db:generate
bun run db:migrate
bun run db:seed
```

### 4. Run both apps in development

```bash
bun run dev
```

Open `http://localhost:3000/signin` and sign in with a seeded account (for example, `maya.lin@velora.io` / `Velora123!`). The seeded workspace is `velora` with 4 members and 32 sample leads. See [docs/MODULE_PATTERN.md](./docs/MODULE_PATTERN.md) for the canonical CRM module blueprint.

### Accounts & sessions

- Every member can open **My account** from the top-right account menu to edit their profile, avatar, job title, department, password, and workspace access.
- Each user has exactly one active session. Signing in on another device revokes the previous session immediately; the old device is redirected to sign-in on its next request.
- Session cookies are HTTP-only. Password hashes use Node's `scrypt` with a per-user salt.

### Languages

- The interface supports **English** and **Tiếng Việt** only.
- Use the language selector in the top bar, the sign-in screen, **My account**, or **Organization → Language & Regional**.
- The organization default language applies to members who have not chosen a personal language.
- Dates, times, and currency continue to use the organization locale/timezone settings.

### 5. Useful Commands

```bash
bun run lint        # Lint backend (oxlint) and frontend (eslint)
bun run build       # Generate Prisma client and build API + web
bun run test        # Run backend unit tests
bun run test:e2e    # Run backend e2e tests
bun run typecheck   # Typecheck Next.js frontend
```

### 6. Create a workspace and call tenant-scoped endpoints

```bash
# 1. Create a tenant workspace (public endpoint)
curl -X POST http://localhost:4000/api/tenants \
  -H "Content-Type: application/json" \
  -d '{"name":"Acme Corp","slug":"acme","ownerEmail":"founder@acme.com"}'

# 2. Query tenant-scoped endpoints with x-tenant-slug (or x-tenant-id)
curl http://localhost:4000/api/contacts -H "x-tenant-slug: acme"
```

- Web: `http://localhost:3000`
- API Health: `http://localhost:4000/api/health`
- API Routes: `/api/tenants`, `/api/companies`, `/api/contacts`, `/api/deals`, `/api/activities`
