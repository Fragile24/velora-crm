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

- `API_PROXY_TARGET` - Backend API origin for the Next.js same-origin `/api/*` proxy (defaults to `API_PUBLIC_URL`, then `NEXT_PUBLIC_API_URL`, then `http://localhost:4000`)
- `NEXT_PUBLIC_API_URL` - Optional explicit API base URL for the browser; leave unset/empty to use the same-origin `/api/*` proxy so cookies stay first-party

## Guidelines

- Reuse CRM primitives under `src/components/crm/` (`DataTable`, `PaginationBar`, `BulkActionBar`, `ConfirmDeleteDialog`, `DetailTabs`).
- Keep UI guidelines in [docs/UI_GUIDELINES.md](../../docs/UI_GUIDELINES.md) and module structure in [docs/MODULE_PATTERN.md](../../docs/MODULE_PATTERN.md).
- Maintain EN/VI translation key parity in `src/lib/i18n/messages.ts`.
