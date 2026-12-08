# Velora CRM

Multi-tenant CRM monorepo built with **Next.js** (React 19, Tailwind CSS, `ui-sdk`), **NestJS**, **Prisma**, and **PostgreSQL Row-Level Security (RLS)**.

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
│   │       ├── companies/              # Tenant-scoped companies module
│   │       ├── contacts/               # Tenant-scoped contacts module
│   │       ├── deals/                  # Tenant-scoped deals module
│   │       └── activities/             # Tenant-scoped activities module
│   └── web/                            # Next.js 16 + React 19 + Tailwind CSS + ui-sdk
├── docker/
│   └── postgres/init/                  # Creates non-superuser `velora_app` role for RLS
├── docker-compose.yml
└── package.json
```

## Multi-Tenant Row-Level Isolation (PostgreSQL RLS)

Every tenant-scoped table (`tenant_members`, `companies`, `contacts`, `deals`, `activities`) carries a `tenant_id` column, composite tenant indexes, tenant-scoped unique constraints, and fail-closed PostgreSQL Row-Level Security policies:

- **Runtime Role (`DATABASE_URL`):** connects as `velora_app` (`NOSUPERUSER NOBYPASSRLS`) so PostgreSQL physically enforces RLS on every query.
- **Migration Role (`DIRECT_DATABASE_URL`):** connects as `postgres` (table owner) to apply Prisma migrations and RLS policies.
- **Per-Request Scoping:** `TenantContextMiddleware` initializes an `AsyncLocalStorage` store, `TenantGuard` resolves and validates `x-tenant-id` or `x-tenant-slug` headers, and `TenantDbService.withTenant()` runs `SELECT set_config('app.current_tenant_id', $1, true)` inside each transaction (pool-safe `SET LOCAL`).

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 3. Start PostgreSQL & apply migrations

```bash
npm run db:up
npm run db:generate
npm run db:migrate
```

### 4. Run both apps in development

```bash
npm run dev
```

### 5. Create a workspace and call tenant-scoped endpoints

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
