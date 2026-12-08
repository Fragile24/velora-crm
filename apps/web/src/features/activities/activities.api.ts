import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import { ACTIVITY_MODULE_CONFIG } from "./activities.constants";
import type {
  AccountOption,
  ActivityFilters,
  ActivityFormValues,
  ActivityMassUpdateField,
  ActivityModuleType,
  ActivityQueryState,
  ActivityRecord,
  BulkActivityTarget,
  ContactOption,
  DealOption,
  PaginatedActivitiesResponse,
} from "./activities.types";

function dateFieldParams(moduleType: ActivityModuleType) {
  return moduleType === "TASK"
    ? ({ from: "dueFrom", to: "dueTo" } as const)
    : ({ from: "startFrom", to: "startTo" } as const);
}

export function serializeActivityFilters(
  moduleType: ActivityModuleType,
  filters: ActivityFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  const dateKeys = dateFieldParams(moduleType);
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.status.length > 0 ? { status: filters.status } : {}),
    ...(filters.priority.length > 0 ? { priority: filters.priority } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.accountId ? { accountId: filters.accountId } : {}),
    ...(filters.dateFrom.trim()
      ? { [dateKeys.from]: filters.dateFrom.trim() }
      : {}),
    ...(filters.dateTo.trim()
      ? { [dateKeys.to]: filters.dateTo.trim() }
      : {}),
  };
}

export function buildActivitySearchParams(
  moduleType: ActivityModuleType,
  state: ActivityQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const serialized = serializeActivityFilters(moduleType, state.filters);
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  return params;
}

function toIsoOrNull(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function mapFormToApiBody(values: ActivityFormValues) {
  return {
    ownerId: values.ownerId || null,
    accountId: values.accountId || null,
    contactId: values.contactId || null,
    dealId: values.dealId || null,
    subject: values.subject.trim(),
    body: values.body.trim() || null,
    priority: values.priority,
    status: values.status,
    location: values.location.trim() || null,
    dueAt: toIsoOrNull(values.dueAt),
    startAt: toIsoOrNull(values.startAt),
    endAt: toIsoOrNull(values.endAt),
    durationMinutes: values.durationMinutes,
    callDirection: values.callDirection || null,
    callResult: values.callResult.trim() || null,
  };
}

function basePath(moduleType: ActivityModuleType): string {
  return ACTIVITY_MODULE_CONFIG[moduleType].basePath;
}

export function listActivities(
  moduleType: ActivityModuleType,
  state: ActivityQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedActivitiesResponse> {
  const query = buildActivitySearchParams(moduleType, state).toString();
  return apiFetch<PaginatedActivitiesResponse>(
    `/api${basePath(moduleType)}?${query}`,
    { tenantSlug, signal },
  );
}

export function getActivity(
  moduleType: ActivityModuleType,
  id: string,
  tenantSlug: string,
): Promise<ActivityRecord> {
  return apiFetch<ActivityRecord>(`/api${basePath(moduleType)}/${id}`, {
    tenantSlug,
  });
}

export function createActivity(
  moduleType: ActivityModuleType,
  values: ActivityFormValues,
  tenantSlug: string,
): Promise<ActivityRecord> {
  return apiFetch<ActivityRecord>(`/api${basePath(moduleType)}`, {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateActivity(
  moduleType: ActivityModuleType,
  id: string,
  values: ActivityFormValues,
  tenantSlug: string,
): Promise<ActivityRecord> {
  return apiFetch<ActivityRecord>(`/api${basePath(moduleType)}/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteActivity(
  moduleType: ActivityModuleType,
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/api${basePath(moduleType)}/${id}`,
    { method: "DELETE", tenantSlug },
  );
}

export function massUpdateActivities(
  moduleType: ActivityModuleType,
  payload: BulkActivityTarget & {
    field: ActivityMassUpdateField;
    value: string | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>(
    `/api${basePath(moduleType)}/mass-update`,
    { method: "PATCH", tenantSlug, body: payload },
  );
}

export function massDeleteActivities(
  moduleType: ActivityModuleType,
  target: BulkActivityTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>(
    `/api${basePath(moduleType)}/mass-delete`,
    { method: "POST", tenantSlug, body: target },
  );
}

export function exportActivities(
  moduleType: ActivityModuleType,
  payload: BulkActivityTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  const config = ACTIVITY_MODULE_CONFIG[moduleType];
  return apiDownload(
    `/api${config.basePath}/export`,
    payload,
    tenantSlug,
    `velora-${config.plural.toLowerCase()}.${payload.format}`,
  );
}

export function listAccountOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<AccountOption[]> {
  return apiFetch<{ items: AccountOption[] }>(
    "/api/accounts?page=1&pageSize=100&sortBy=name&sortOrder=asc",
    { tenantSlug, signal },
  ).then((response) => response.items);
}

interface ContactOptionsResponse {
  items: {
    id: string;
    fullName: string;
    accountId: string | null;
    accountName: string | null;
  }[];
}

export function listContactOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<ContactOption[]> {
  return apiFetch<ContactOptionsResponse>(
    "/api/contacts?page=1&pageSize=100&sortBy=lastName&sortOrder=asc",
    { tenantSlug, signal },
  ).then((response) => response.items);
}

export function listDealOptions(
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<DealOption[]> {
  return apiFetch<{
    items: { id: string; title: string; accountId: string | null }[];
  }>("/api/deals?page=1&pageSize=100&sortBy=title&sortOrder=asc", {
    tenantSlug,
    signal,
  }).then((response) =>
    response.items.map((deal) => ({
      id: deal.id,
      title: deal.title,
      accountId: deal.accountId,
    })),
  );
}
