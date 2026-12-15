# Velora CRM Web

Next.js frontend application for **Velora CRM**, built with React 19, Tailwind CSS, and `ui-sdk`.

## Commands (Bun)

Run from `apps/web` (or via root workspace scripts):

```bash
bun install
bun run dev
```

Verification & production:

```bash
bun run lint
bun run typecheck
bun run build
bun run start
```

## Environment Variables

- `NEXT_PUBLIC_API_URL` — Base URL of the NestJS API (defaults to `http://localhost:4000`)

## Guidelines

- Reuse CRM primitives under `src/components/crm/` (`DataTable`, `PaginationBar`, `BulkActionBar`, `ConfirmDeleteDialog`, `DetailTabs`).
- Keep UI guidelines in [docs/UI_GUIDELINES.md](../../docs/UI_GUIDELINES.md) and module structure in [docs/MODULE_PATTERN.md](../../docs/MODULE_PATTERN.md).
- Maintain EN/VI translation key parity in `src/lib/i18n/messages.ts`.
