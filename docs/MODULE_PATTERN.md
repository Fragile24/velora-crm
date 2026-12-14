# Velora CRM — Canonical Module Pattern (Reference: `Leads`)

Every new CRM module (`Contacts`, `Companies`, `Deals`, `Quotes`, etc.) MUST follow the pattern established by the **Leads** module so backend RLS isolation, API contracts, frontend UX, accessibility, and code-size limits stay consistent across the entire application.

## 1. Database & PostgreSQL Row-Level Security (RLS)

1. Add the Prisma model in `apps/api/prisma/schema.prisma`:
   - Include `tenantId String @map("tenant_id")` referencing `Tenant` with `onDelete: Cascade`.
   - Map table names to `snake_case` plural (`@@map("leads")`) and columns to `snake_case` (`@map(...)`).
   - Add composite tenant indexes starting with `tenantId` (`@@index([tenantId, createdAt])`, `@@index([tenantId, status])`, etc.).
2. Generate incremental DDL with `bunx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` and save to `apps/api/prisma/migrations/<timestamp>_<name>/migration.sql`.
3. Append PostgreSQL RLS statements and runtime role grants to every tenant-scoped table in the migration SQL:
   ```sql
   ALTER TABLE "<table_name>" ENABLE ROW LEVEL SECURITY;
   ALTER TABLE "<table_name>" FORCE ROW LEVEL SECURITY;
   CREATE POLICY "<table_name>_tenant_isolation" ON "<table_name>"
     USING ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''))
     WITH CHECK ("tenant_id" = NULLIF(current_setting('app.current_tenant_id', true), ''));

   DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'velora_app') THEN
       GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "<table_name>" TO velora_app;
     END IF;
   END
   $$;
   ```

## 2. Backend Module Layout (`apps/api/src/<module>/`)

Follow the exact structure in `apps/api/src/leads/`:

```text
apps/api/src/<module>/
├── dto/
│   ├── create-<entity>.dto.ts       # Create & Update DTO interfaces
│   ├── <entity>-query.dto.ts        # Filter, search, sort & pagination parser
│   ├── <entity>-bulk.dto.ts         # Bulk target (ids OR selectAllMatching + filters), mass update/delete/email/export
│   └── <entity>-response.dto.ts     # Response DTO + explicit mapper (never leak raw ORM rows)
├── <module>.constants.ts            # Picklist enums, allowed sort fields, mass-updatable allowlist, export columns
├── <module>.export.ts               # Export column map + CSV/JSON serializer via `common/export/csv.util.ts`
├── <module>.repository.ts           # ALL queries wrapped in `TenantDbService.withTenant()` (pool-safe RLS)
├── <module>.service.ts              # Validation, business rules, bulk orchestration
├── <module>.service.spec.ts         # Unit tests
├── <module>.controller.ts           # HTTP-only; register static bulk/export routes BEFORE `:id` routes
└── <module>.module.ts               # Registered in `AppModule`
```

### Standard Endpoint Contract
- `GET /api/<module>` — Filter, search, sort (`sortBy`, `sortOrder`), paginate (`page`, `pageSize`) -> `{ items, meta: { total, page, pageSize, pageCount } }`
- `GET /api/<module>/:id` — Single record detail
- `POST /api/<module>` — Create record
- `PATCH /api/<module>/:id` — Modify record
- `DELETE /api/<module>/:id` — Delete single record
- `PATCH /api/<module>/mass-update` — Bulk field update (`ids` or `selectAllMatching + filters`)
- `POST /api/<module>/mass-delete` — Bulk delete (`ids` or `selectAllMatching + filters`)
- `POST /api/<module>/mass-email` — Bulk email honoring `emailOptOut` & persisting `MassEmailLog` (for person/lead/contact modules)
- `POST /api/<module>/export` — Streaming CSV or JSON download with column picker and formula-injection protection

## 3. Frontend Reusable Primitives & Feature Layout (`apps/web/src/`)

Reuse the shared primitives in `apps/web/src/components/crm/`:
- `CrmShell` — Top navigation bar + workspace switcher (`x-tenant-slug`)
- `DataTable` — Accessible sortable table (`<th aria-sort>` + `<button type="button" aria-description="Sortable">`), `@ui-sdk/react/checkbox` `CheckboxGroup` + `parent` header checkbox, keyboard-scrollable region, live sort status announcement
- `PaginationBar` — `@ui-sdk/react/pagination` + rows-per-page `Select`
- `BulkActionBar` — Contextual selection bar mounted at the top of the table via `DataTable`'s `topBar` prop, with cross-page *"Select all N matching"* expansion
- `ConfirmDeleteDialog` — `@ui-sdk/react/alert-dialog` with async `action` pending state
- `CrmAvatar` — Safe tenant-supplied avatar with initials/icon fallback, `person` and `organization` variants
- `AvatarUploadField` — Square-image upload with client-side resize and live preview for create/edit forms
- `DetailField` — Read-only label/value cell; pair with `CRM_FORM_GRID_CLASS` so detail views mirror the 3-column create form

Organize each feature under `apps/web/src/features/<module>/` (keeping every file well under the 1,000-line lint limit):

```text
apps/web/src/features/<module>/
├── <module>.types.ts
├── <module>.constants.ts
├── <module>.api.ts
└── components/
    ├── <module>-workspace.tsx        # List view orchestrator
    ├── <module>-filter-panel.tsx     # Collapsible `<search>` multi-facet filter sidebar
    ├── <module>-table.tsx            # Columns + row `@ui-sdk/react/menu` actions wired to `DataTable`
    ├── mass-update-dialog.tsx        # `@ui-sdk/react/dialog`
    ├── mass-email-dialog.tsx         # `@ui-sdk/react/dialog` with merge tags & opt-out warning
    ├── export-<module>-dialog.tsx    # `@ui-sdk/react/dialog` (Scope, CSV/JSON, Column picker)
    ├── <entity>-form.tsx             # Sticky bar with Cancel, Save and New, Save + section components
    ├── <entity>-detail-view.tsx      # Read-only detail view with Print, Edit, Delete
    ├── edit-<entity>-client.tsx      # Loads record for edit route
    └── <module>-print-view.tsx       # Dedicated `@media print` view with `window.print()`
```

### Standard App Router Routes (`apps/web/src/app/<module>/`)
- `/<module>` — List workspace
- `/<module>/new` — Create form (`Cancel`, `Save and New`, `Save`)
- `/<module>/[id]` — Detail view (wrap `await params` inside `<Suspense>` for Next.js 16 Cache Components)
- `/<module>/[id]/edit` — Modify form (`Cancel`, `Save and New`, `Save`; wrap `await params` inside `<Suspense>`)
- `/<module>/print` — Print View (wrapped in `<Suspense>`)

## 4. Notes Section (Every Detail View)

Notes are a cross-module feature, not a standalone list page. Every CRM record detail view mounts the shared section:

```tsx
<NotesSection entityType="LEAD" entityId={lead.id} />
```

- Supported `entityType` values: `LEAD`, `ACCOUNT`, `CONTACT`, `DEAL`, `CAMPAIGN`, `ACTIVITY` (tasks, meetings, and calls all use `ACTIVITY`).
- Backend: `apps/api/src/notes/` exposes `GET /api/notes?entityType=&entityId=`, plus `POST`, `PATCH`, and `DELETE` on `/api/notes`.
- Storage: `Note.bodyHtml` is sanitized on every write with the strict allowlist in `notes.sanitize.ts`. Never bypass `sanitizeNoteHtml()`.
- Frontend: `apps/web/src/features/notes/` owns the rich-text editor, note cards, APIs, and client-side re-sanitization. Reuse `NotesSection`; do not build per-module note UIs.
- Permissions: `notes:read`, `notes:create`, `notes:update`, `notes:delete` (backfilled for roles with matching CRM access).

## 5. Documents Module (Cross-Module + Standalone List)

Documents can be attached to any CRM record and are also listed globally at `/documents`.

- Detail pages mount the shared section below Notes:
  ```tsx
  <DocumentsSection entityType="LEAD" entityId={lead.id} />
  ```
- Supported `entityType` values match Notes: `LEAD`, `ACCOUNT`, `CONTACT`, `DEAL`, `CAMPAIGN`, `ACTIVITY`.
- Upload limit: **5 MB per document**, enforced in the UI and by Multer.
- Backend: `apps/api/src/documents/` stores metadata plus the binary in PostgreSQL (`documents.data`), so no filesystem or external object storage is required.
- Endpoints:
  - `GET /api/documents` — paginated, searchable, optional `entityType` / `entityId`
  - `POST /api/documents` — multipart upload (`entityType`, `entityId`, `file`)
  - `GET /api/documents/:id/download` — attachment download
  - `DELETE /api/documents/:id`
- Frontend: `apps/web/src/features/documents/` owns `DocumentsSection`, the standalone `DocumentsWorkspace` at `/documents`, API helpers, and the sidebar entry.
- Permissions: `documents:read`, `documents:create`, `documents:delete` (backfilled for roles with matching CRM access).

## 6. Record Links (Leads ↔ Campaigns ↔ Deals)

Leads are linked bidirectionally to campaigns and deals through explicit tenant-scoped join tables (`lead_campaign_links`, `lead_deal_links`) with RLS and cascade cleanup.

- Detail sections:
  - Lead detail: `LeadCampaignsSection` and `LeadDealsSection`
  - Campaign detail: `<LinkedLeadsSection mode="campaign" sourceId={campaign.id} />`
  - Deal detail: `<LinkedLeadsSection mode="deal" sourceId={deal.id} />`
- API:
  - `GET/POST /api/leads/:id/campaigns`, `DELETE /api/leads/:id/campaigns/:campaignId`
  - `GET/POST /api/leads/:id/deals`, `DELETE /api/leads/:id/deals/:dealId`
  - `GET/POST /api/campaigns/:id/leads`, `DELETE /api/campaigns/:id/leads/:leadId`
  - `GET/POST /api/deals/:id/leads`, `DELETE /api/deals/:id/leads/:leadId`
- Reads use the source module's read permission; link/unlink uses its update permission.
- Frontend helpers live in `apps/web/src/features/record-links/`; reuse `LinkPickerDialog` for any future many-to-many record picker.

## 7. First-Run Onboarding

New users complete a first-run wizard at `/onboarding` before entering the CRM shell.

- `User.onboardingCompletedAt` tracks completion. Existing users are backfilled on migration; newly created member accounts start unset.
- Steps are permission-aware:
  - Profile (everyone)
  - Workspace defaults (`organization:update`)
  - Team invitations (`invitations:create`)
  - Ready / quick start (everyone)
- Profile and workspace steps reuse the account and organization APIs. Invitations reuse the bulk invitation endpoint.
- Completion uses `POST /api/account/onboarding`. `CrmShell` and the sign-in flow redirect users with an unset timestamp to `/onboarding`.
- UI lives in `apps/web/src/features/onboarding/`; keep step data in state so Back never loses input.

## 5. Change Timeline (Every Detail View)

Every CRM record detail view exposes an **Overview / Timeline** pair through the shared `DetailTabs` wrapper. The Timeline tab is the tenant-scoped, read-only audit trail for that record.

```tsx
<DetailTabs
  timeline={<RecordTimeline entityType="LEAD" entityId={lead.id} />}
>
  {/* Overview sections and NotesSection */}
</DetailTabs>
```

- Supported `entityType` values: `LEAD`, `ACCOUNT`, `CONTACT`, `DEAL`, `CAMPAIGN`, `ACTIVITY`.
- Backend: `apps/api/src/history/` exposes `GET /api/history?entityType=&entityId=`. Repositories record create, update, delete, and bulk update events inside the same tenant transaction as the record write.
- Storage: `RecordHistory` keeps the actor snapshot, action, changed field labels, previous/new display values, and a `isBulk` marker. Never expose raw ORM rows.
- Frontend: `apps/web/src/components/crm/detail-tabs.tsx` and `apps/web/src/features/history/` own the tabbed shell, filters, date grouping, and diff rendering. Reuse them; do not build per-module timelines.
- Permissions: `history:read` plus the matching module read permission (for example `leads:read`).
