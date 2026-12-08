# Velora CRM — Agent Guidelines

## Package Manager & Runtime
Use **Bun** (`bun install`, `bun run lint`, `bun run build`, `bun run dev`, `bun run test`) across the entire monorepo.

## Monorepo Structure
- `apps/web` — Next.js frontend (React 19, Tailwind CSS, `ui-sdk`, ESLint)
- `apps/api` — NestJS backend (Prisma + PostgreSQL RLS, oxlint; see `apps/api/AGENTS.md`)

## CRM Module Reference Pattern (Mandatory for New Modules)
Before building any new CRM module (`Contacts`, `Companies`, `Deals`, etc.), read [docs/MODULE_PATTERN.md](./docs/MODULE_PATTERN.md) and mirror the **Leads** reference implementation (`apps/api/src/leads/` and `apps/web/src/features/leads/`). Reuse `apps/api/src/common/` and `apps/web/src/components/crm/` primitives instead of duplicating tables, pagination, bulk bars, or confirmation dialogs.

## Code Size Limit
Both backend (`apps/api/.oxlintrc.json`) and frontend (`apps/web/eslint.config.mjs`) enforce a strict **1,000-line maximum** per file and per function/component (`max-lines` and `max-lines-per-function`). Keep modules and components small and split them before approaching the limit.

## ui-sdk (Frontend — `apps/web`)
Before using `ui-sdk`, follow the `ui-sdk` skill if it's installed, and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (`node_modules/@ui-sdk/react/docs/llms.txt` inside `apps/web`). To build a new component, also search `apps/web/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
