# Velora CRM API

NestJS backend API for **Velora CRM**, backed by Prisma ORM and PostgreSQL Row-Level Security (RLS).

## Architecture

- **Framework:** NestJS (Express adapter, ESM TypeScript)
- **Database & RLS:** Prisma (`@prisma/adapter-pg`) connecting as `velora_app` (`NOSUPERUSER NOBYPASSRLS`). `TenantDbService.withTenant()` binds `app.current_tenant_id` inside each database transaction so PostgreSQL RLS enforces workspace isolation.
- **Auth & RBAC:** Cookie-backed sessions with `scrypt` password hashes, Google/Microsoft OAuth sign-in, fine-grained role permissions (`PermissionsGuard`), and plan feature entitlements (`PlanFeatureGuard`).
- **Modules:** `auth`, `tenancy`, `tenants`, `rbac`, `organization`, `billing`, `platform-admin`, `leads`, `contacts`, `accounts`, `deals`, `activities`, `campaigns`, `notes`, `documents`, `history`, `analytics`, `record-links`, and `health`.

## Commands (Bun)

Run from `apps/api` (or via root workspace scripts):

```bash
bun install
bun run prisma:generate
bun run prisma:migrate
bun run prisma:seed
bun run start:dev
```

Verification & production:

```bash
bun run lint
bunx tsc --noEmit
bun run test
bun run build
bun run start:prod
```

## Key Environment Variables

See `apps/api/.env.example` for the full list:

- `DATABASE_URL` — PostgreSQL connection string for the non-superuser runtime role (`velora_app`)
- `DIRECT_DATABASE_URL` — PostgreSQL connection string for Prisma migrations
- `CORS_ORIGIN` — Comma-separated allowed frontend origins
- `WEB_APP_URL` — Web application base URL for OAuth and billing callbacks
- `API_PUBLIC_URL` — Public API origin used to construct OAuth/webhook callback URLs
- `TRUST_PROXY` — Set to `true` (or proxy hop count) when deployed behind a reverse proxy
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` — Billing provider configuration

## Google & Microsoft OAuth Sign-In

OAuth sign-in is enabled per provider when its client ID and secret are set in `.env`.

1. **Google** — create an OAuth 2.0 Client in Google Cloud Console, add the authorized redirect URI `http://localhost:3000/api/auth/oauth/google/callback` (the web origin proxies `/api/*` to the API), then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
2. **Microsoft** — create an App registration in Microsoft Entra, add the redirect URI `http://localhost:3000/api/auth/oauth/microsoft/callback` (the web origin proxies `/api/*` to the API), then set `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, and optionally `MICROSOFT_TENANT_ID` (defaults to `common`).
3. Set `WEB_APP_URL` (defaults to `CORS_ORIGIN`) so the callback redirects back to the web app. OAuth callbacks default to `WEB_APP_URL` (proxied by the web app) so session cookies stay first-party.

Users are matched by their verified provider email to an existing Velora account. OAuth does not create workspace memberships; the email must already belong to an active workspace member.
