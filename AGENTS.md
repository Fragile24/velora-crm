# Velora CRM — Agent Guidelines

## Package Manager & Runtime
Use **Bun** (`bun install`, `bun run lint`, `bun run build`, `bun run dev`, `bun run test`) across the entire monorepo.

## Monorepo Structure
- `apps/web` — Next.js frontend (React 19, Tailwind CSS, `ui-sdk`, ESLint)
- `apps/api` — NestJS backend (Prisma + PostgreSQL RLS, oxlint; see `apps/api/AGENTS.md`)

## Code Size Limit
Both backend (`apps/api/.oxlintrc.json`) and frontend (`apps/web/eslint.config.mjs`) enforce a strict **1,000-line maximum** per file and per function/component (`max-lines` and `max-lines-per-function`). Keep modules and components small and split them before approaching the limit.

## ui-sdk (Frontend — `apps/web`)
Before using `ui-sdk`, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt` (resolved from workspace root or `apps/web/node_modules/@ui-sdk/react/docs/llms.txt`). To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
