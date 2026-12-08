# Velora CRM — Agent Guidelines

## Monorepo Structure
- `apps/web` — Next.js frontend (React 19, Tailwind CSS, `ui-sdk`)
- `apps/api` — NestJS backend (Prisma + PostgreSQL; see `apps/api/AGENTS.md`)

## ui-sdk (Frontend — `apps/web`)
Before using `ui-sdk`, follow the `ui-sdk` skill if it's installed, and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (`node_modules/@ui-sdk/react/docs/llms.txt` inside `apps/web`). To build a new component, also search `apps/web/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
