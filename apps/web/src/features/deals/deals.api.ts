import type { SortOrder } from "@/components/crm/data-table";
import { apiDownload, apiFetch } from "@/lib/api-client";
import type {
  BulkDealTarget,
  AccountOption,
  ContactOption,
  DealFilters,
  DealFormValues,
  DealQueryState,
  DealRecord,
  MassUpdateField,
  PaginatedDealsResponse,
} from "./deals.types";

export function serializeDealFilters(
  filters: DealFilters,
): Record<string, string | string[] | boolean | number | undefined> {
  return {
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
    ...(filters.stage.length > 0 ? { stage: filters.stage } : {}),
    ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
    ...(filters.accountId ? { accountId: filters.accountId } : {}),
    ...(filters.minValue.trim() ? { minValue: filters.minValue.trim() } : {}),
    ...(filters.maxValue.trim() ? { maxValue: filters.maxValue.trim() } : {}),
    ...(filters.expectedCloseFrom.trim()
      ? { expectedCloseFrom: filters.expectedCloseFrom.trim() }
      : {}),
    ...(filters.expectedCloseTo.trim()
      ? { expectedCloseTo: filters.expectedCloseTo.trim() }
      : {}),
  };
}

export function buildDealSearchParams(
  state: DealQueryState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("pageSize", String(state.pageSize));
  params.set("sortBy", state.sortBy);
  params.set("sortOrder", state.sortOrder);

  const f = state.filters;
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.stage.length > 0) params.set("stage", f.stage.join(","));
  if (f.ownerId) params.set("ownerId", f.ownerId);
  if (f.accountId) params.set("accountId", f.accountId);
  if (f.minValue.trim()) params.set("minValue", f.minValue.trim());
  if (f.maxValue.trim()) params.set("maxValue", f.maxValue.trim());
  if (f.expectedCloseFrom.trim()) {
    params.set("expectedCloseFrom", f.expectedCloseFrom.trim());
  }
  if (f.expectedCloseTo.trim()) {
    params.set("expectedCloseTo", f.expectedCloseTo.trim());
  }

  return params;
}

const ZERO_DECIMAL_CURRENCIES = new Set(["JPY", "VND"]);

function toStoredDealValue(value: number | null, currency: string): number {
  const factor = ZERO_DECIMAL_CURRENCIES.has(currency) ? 1 : 100;
  return Math.round((value ?? 0) * factor);
}

function mapFormToApiBody(values: DealFormValues) {
  return {
    ownerId: values.ownerId || null,
    accountId: values.accountId || null,
    contactId: values.contactId || null,
    title: values.title.trim(),
    valueCents: toStoredDealValue(values.value, values.currency),
    currency: values.currency,
    stage: values.stage,
    expectedCloseAt: values.expectedCloseAt || null,
    description: values.description.trim() || null,
  };
}

export function listDeals(
  state: DealQueryState,
  tenantSlug: string,
  signal?: AbortSignal,
): Promise<PaginatedDealsResponse> {
  const query = buildDealSearchParams(state).toString();
  return apiFetch<PaginatedDealsResponse>(`/api/deals?${query}`, {
    tenantSlug,
    signal,
  });
}

export function getDeal(id: string, tenantSlug: string): Promise<DealRecord> {
  return apiFetch<DealRecord>(`/api/deals/${id}`, { tenantSlug });
}

export function createDeal(
  values: DealFormValues,
  tenantSlug: string,
): Promise<DealRecord> {
  return apiFetch<DealRecord>("/api/deals", {
    method: "POST",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function updateDeal(
  id: string,
  values: DealFormValues,
  tenantSlug: string,
): Promise<DealRecord> {
  return apiFetch<DealRecord>(`/api/deals/${id}`, {
    method: "PATCH",
    tenantSlug,
    body: mapFormToApiBody(values),
  });
}

export function deleteDeal(
  id: string,
  tenantSlug: string,
): Promise<{ id: string; deleted: boolean }> {
  return apiFetch<{ id: string; deleted: boolean }>(`/api/deals/${id}`, {
    method: "DELETE",
    tenantSlug,
  });
}

export function massUpdateDeals(
  payload: BulkDealTarget & {
    field: MassUpdateField;
    value: string | null;
  },
  tenantSlug: string,
): Promise<{ updatedCount: number }> {
  return apiFetch<{ updatedCount: number }>("/api/deals/mass-update", {
    method: "PATCH",
    tenantSlug,
    body: payload,
  });
}

export function massDeleteDeals(
  target: BulkDealTarget,
  tenantSlug: string,
): Promise<{ deletedCount: number }> {
  return apiFetch<{ deletedCount: number }>("/api/deals/mass-delete", {
    method: "POST",
    tenantSlug,
    body: target,
  });
}

export function exportDeals(
  payload: BulkDealTarget & {
    format: "csv" | "json";
    columns: string[];
    sortBy: string;
    sortOrder: SortOrder;
  },
  tenantSlug: string,
) {
  return apiDownload(
    "/api/deals/export",
    payload,
    tenantSlug,
    `velora-deals.${payload.format}`,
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
    email: string;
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
